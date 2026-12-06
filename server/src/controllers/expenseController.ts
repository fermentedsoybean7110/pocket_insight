import { Request, Response } from 'express';
import type { FilterQuery } from 'mongoose';
import { Expense, type IExpense } from '../models/Expense.js';
import {
  createExpenseSchema,
  updateExpenseSchema,
  queryExpensesSchema,
} from '../validation/schemas.js';

/** クエリの期間・カテゴリ条件で支出を絞り込み、日付の降順で返す。
 * @param req Request - `from`、`to`、`category` を含む Express request。
 * @param res Response - HTTP 応答。入力不正時は 400、成功時は 200。
 * @returns Promise<Response | undefined> - エラー応答、または応答完了後の Promise。
 */
export async function getExpenses(req: Request, res: Response) {
  const parsed = queryExpensesSchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid query parameters',
        details: parsed.error.issues,
      },
    });
  }

  const { from, to, category } = parsed.data;
  const filter: FilterQuery<IExpense> = {};

  if (from || to) {
    const dateFilter: { $gte?: Date; $lte?: Date } = {};
    if (from) dateFilter.$gte = new Date(from);
    if (to) dateFilter.$lte = new Date(to);
    filter.date = dateFilter;
  }

  if (category) {
    filter.category = category;
  }

  const expenses = await Expense.find(filter).sort({ date: -1 });
  res.json(expenses);
}

/** リクエスト body を検証し、新しい支出を保存する。
 * @param req Request - 作成する支出データを含む Express request。
 * @param res Response - HTTP 応答。入力不正時は 400、作成成功時は 201。
 * @returns Promise<Response | undefined> - エラー応答、または応答完了後の Promise。
 */
export async function createExpense(req: Request, res: Response) {
  const parsed = createExpenseSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request body',
        details: parsed.error.issues,
      },
    });
  }

  const expense = new Expense(parsed.data);
  await expense.save();

  res.status(201).json(expense);
}

/** 指定月の合計金額・カテゴリ別金額・件数を集計する。
 * @param req Request - `YYYY-MM` 形式の `month` route parameter を含む request。
 * @param res Response - HTTP 応答。形式不正時は 400、成功時は 200。
 * @returns Promise<Response | undefined> - エラー応答、または応答完了後の Promise。
 */
export async function getSummary(req: Request, res: Response) {
  const { month } = req.params;

  if (!month || !/^\d{4}-\d{2}$/.test(month)) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid month format. Use YYYY-MM',
      },
    });
  }

  const [year, monthNum] = month.split('-').map(Number);
  const startDate = new Date(year, monthNum - 1, 1);
  const endDate = new Date(year, monthNum, 0, 23, 59, 59, 999);

  const expenses = await Expense.find({
    date: { $gte: startDate, $lte: endDate },
  });

  const summary = expenses.reduce(
    (acc, exp) => {
      acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
      return acc;
    },
    {} as Record<string, number>
  );

  const total = expenses.reduce((sum, exp) => sum + exp.amount, 0);

  res.json({ total, summary, count: expenses.length });
}

/** 指定 ID の支出を更新し、更新後のデータを返す。
 * @param req Request - `id` route parameter と更新データを含む Express request。
 * @param res Response - HTTP 応答。入力不正時は 400、未発見時は 404、成功時は 200。
 * @returns Promise<Response | undefined> - エラー応答、または応答完了後の Promise。
 */
export async function updateExpense(req: Request, res: Response) {
  const { id } = req.params;
  const parsed = updateExpenseSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request body',
        details: parsed.error.issues,
      },
    });
  }

  const expense = await Expense.findByIdAndUpdate(id, parsed.data, {
    new: true,
    runValidators: true,
  });

  if (!expense) {
    return res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Expense not found',
      },
    });
  }

  res.json(expense);
}

/** 指定 ID の支出を削除する。
 * @param req Request - 削除対象の `id` route parameter を含む Express request。
 * @param res Response - HTTP 応答。未発見時は 404、削除成功時は 200。
 * @returns Promise<Response | undefined> - エラー応答、または応答完了後の Promise。
 */
export async function deleteExpense(req: Request, res: Response) {
  const { id } = req.params;

  const expense = await Expense.findByIdAndDelete(id);

  if (!expense) {
    return res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Expense not found',
      },
    });
  }

  res.json({ message: 'Deleted successfully' });
}
