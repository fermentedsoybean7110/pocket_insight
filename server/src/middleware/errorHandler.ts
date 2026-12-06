import { Request, Response, NextFunction } from 'express';

interface ErrorWithCode extends Error {
  code?: string;
  statusCode?: number;
}

/** Express のエラーを共通 JSON 形式に変換して応答する。
 * @param err ErrorWithCode - statusCode/code を持つ可能性のあるエラー。
 * @param req Request - エラーが発生した Express request。
 * @param res Response - クライアントへエラー応答を返す Response。
 * @param _next NextFunction - Express middleware chain の次関数（この handler では未使用）。
 * @returns void - HTTP 応答を送信する。
 */
export function errorHandler(
  err: ErrorWithCode,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_SERVER_ERROR';
  const message = err.message || 'Internal server error';

  console.error(`[ERROR] ${code}:`, message);

  res.status(statusCode).json({
    error: {
      code,
      message,
    },
  });
}
