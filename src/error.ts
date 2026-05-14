import assert from "node:assert";
import type {DiagnosticCategory, DiagnosticLocation} from "./diagnostic.js";

interface HttpErrorOptions extends ErrorOptions {
  details?: unknown;
}

export class HttpError extends Error {
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(message: string, statusCode: number, options?: HttpErrorOptions) {
    const {details, ...errorOptions} = options ?? {};
    super(message, errorOptions);
    this.statusCode = statusCode;
    this.details = details;
    Error.captureStackTrace(this, HttpError);
  }
}

export function enoent(path: string): NodeJS.ErrnoException {
  return Object.assign(new Error(`Not found: ${path}`), {code: "ENOENT"});
}

export function isEnoent(error: unknown): error is NodeJS.ErrnoException {
  return isSystemError(error) && error.code === "ENOENT";
}

export function isSystemError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}

export function isHttpError(error: unknown): error is HttpError {
  return error instanceof Error && "statusCode" in error;
}

export function isApiError(error: unknown): error is HttpError & {details: {errors: {code: string}[]}} {
  return (
    isHttpError(error) &&
    !!error.details &&
    typeof error.details === "object" &&
    "errors" in error.details &&
    Array.isArray(error.details.errors) &&
    error.details.errors.every((e) => typeof e === "object" && "code" in e)
  );
}

/** Throw this to indicate the CLI should exit with a non-zero exit code. */
export class CliError extends Error {
  public readonly exitCode: number;
  public readonly print: boolean;

  constructor(
    message: string,
    {exitCode = 1, print = true, ...options}: ErrorOptions & {exitCode?: number; print?: boolean} = {}
  ) {
    super(message, options);
    this.exitCode = exitCode;
    this.print = print;
  }

  /** Use in tests to check if a thrown error is the error you expected. */
  static assert(
    error: unknown,
    {message, exitCode = 1, print = true}: {message?: RegExp | string; exitCode?: number; print?: boolean} = {}
  ): asserts error is CliError {
    assert.ok(error instanceof Error, `Expected error to be an Error but got ${error}`);
    assert.ok(error instanceof CliError, `Expected error to be a CliError but got ${error.message}\n${error.stack}`);
    if (typeof message === "string") {
      assert.equal(error.message, message);
    } else if (message instanceof RegExp) {
      assert.ok(
        message.test(error.message),
        `Expected error message to match regexp ${message.toString()} but got ${error.message}`
      );
    }
    assert.equal(error.exitCode, exitCode, `Expected exit code to be ${exitCode}, but got ${error.exitCode}`);
    assert.equal(error.print, print, `Expected print to be ${print}, but got ${error.print}`);
  }

  /** Use in tests to check if a thrown error is the error you expected. */
  static match(
    error: unknown,
    {message, exitCode, print}: {message?: RegExp | string; exitCode?: number; print?: boolean} = {}
  ): error is CliError {
    if (!(error instanceof Error)) return false;
    if (!(error instanceof CliError)) return false;
    if (message !== undefined && typeof message === "string" && error.message !== message) return false;
    if (message !== undefined && message instanceof RegExp && !message.test(error.message)) return false;
    if (exitCode !== undefined && error.exitCode !== exitCode) return false;
    if (print !== undefined && error.print !== print) return false;
    return true;
  }
}

export interface DiagnosticErrorDetails {
  category: DiagnosticCategory;
  location?: DiagnosticLocation;
  suggestion?: string;
  details?: string;
}

export class DiagnosticError extends Error {
  public readonly diagnostic: DiagnosticErrorDetails;

  constructor(message: string, diagnostic: DiagnosticErrorDetails, options?: ErrorOptions) {
    super(message, options);
    this.diagnostic = diagnostic;
    Error.captureStackTrace(this, DiagnosticError);
  }

  static fromError(error: Error, diagnostic: DiagnosticErrorDetails, options?: ErrorOptions): DiagnosticError {
    const diagnosticError = new DiagnosticError(error.message, diagnostic, {
      cause: error,
      ...options
    });
    if (error.stack) {
      diagnosticError.stack = error.stack;
    }
    return diagnosticError;
  }
}

export function isDiagnosticError(error: unknown): error is DiagnosticError {
  return error instanceof Error && "diagnostic" in error;
}

export class ConfigError extends DiagnosticError {
  constructor(message: string, location?: DiagnosticLocation, options?: ErrorOptions) {
    super(message, {
      category: "config",
      location,
      suggestion: "查看 observablehq.config.ts 配置文件"
    }, options);
  }
}

export class DependencyError extends DiagnosticError {
  constructor(message: string, location?: DiagnosticLocation, options?: ErrorOptions) {
    super(message, {
      category: "dependency",
      location,
      suggestion: "检查 package.json 中的依赖配置，运行 npm install 确保所有依赖已安装"
    }, options);
  }
}

export class PageError extends DiagnosticError {
  constructor(message: string, location?: DiagnosticLocation, options?: ErrorOptions) {
    super(message, {
      category: "page",
      location,
      suggestion: "检查页面代码语法和引用是否正确"
    }, options);
  }
}

export class HotReloadError extends DiagnosticError {
  constructor(message: string, location?: DiagnosticLocation, options?: ErrorOptions) {
    super(message, {
      category: "hot-reload",
      location,
      suggestion: "保存文件后检查代码是否有语法错误"
    }, options);
  }
}

export class ModuleLoadError extends DiagnosticError {
  constructor(message: string, location?: DiagnosticLocation, options?: ErrorOptions) {
    super(message, {
      category: "module-load",
      location,
      suggestion: "检查模块路径和导入语句是否正确"
    }, options);
  }
}

export class StyleInjectError extends DiagnosticError {
  constructor(message: string, location?: DiagnosticLocation, options?: ErrorOptions) {
    super(message, {
      category: "style-inject",
      location,
      suggestion: "检查样式文件路径和 CSS 语法是否正确"
    }, options);
  }
}

export class RuntimeError extends DiagnosticError {
  constructor(message: string, location?: DiagnosticLocation, options?: ErrorOptions) {
    super(message, {
      category: "runtime",
      location,
      suggestion: "检查代码运行时逻辑和变量引用"
    }, options);
  }
}
