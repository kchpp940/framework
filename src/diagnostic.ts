export type DiagnosticSeverity = "error" | "warning" | "info";

export type DiagnosticCategory = 
  | "config" 
  | "dependency" 
  | "page" 
  | "runtime"
  | "startup"
  | "hot-reload"
  | "module-load"
  | "style-inject";

export interface DiagnosticLocation {
  file?: string;
  line?: number;
  column?: number;
  path?: string;
}

export interface Diagnostic {
  id: string;
  severity: DiagnosticSeverity;
  category: DiagnosticCategory;
  message: string;
  details?: string;
  location?: DiagnosticLocation;
  timestamp: number;
  stack?: string;
  suggestion?: string;
  related?: Diagnostic[];
}

interface DiagnosticEvent {
  type: "diagnostic";
  diagnostic: Diagnostic;
}

interface ClearDiagnosticsEvent {
  type: "clear";
  category?: DiagnosticCategory;
}

export type DiagnosticSocketMessage = DiagnosticEvent | ClearDiagnosticsEvent;

export class DiagnosticManager {
  private diagnostics: Map<string, Diagnostic[]> = new Map();
  private listeners: Set<(diagnostic: Diagnostic) => void> = new Set();
  private maxDiagnostics: number = 100;

  add(diagnostic: Omit<Diagnostic, "timestamp">): Diagnostic {
    const fullDiagnostic: Diagnostic = {
      ...diagnostic,
      timestamp: Date.now()
    };

    const category = diagnostic.category;
    if (!this.diagnostics.has(category)) {
      this.diagnostics.set(category, []);
    }

    const categoryDiagnostics = this.diagnostics.get(category)!;
    categoryDiagnostics.push(fullDiagnostic);

    if (categoryDiagnostics.length > this.maxDiagnostics) {
      categoryDiagnostics.shift();
    }

    this.notifyListeners(fullDiagnostic);
    return fullDiagnostic;
  }

  addListener(listener: (diagnostic: Diagnostic) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(diagnostic: Diagnostic): void {
    this.listeners.forEach(listener => {
      try {
        listener(diagnostic);
      } catch (error) {
        console.error("Diagnostic listener error:", error);
      }
    });
  }

  clear(category?: DiagnosticCategory): void {
    if (category) {
      this.diagnostics.delete(category);
    } else {
      this.diagnostics.clear();
    }
  }

  getAll(): Diagnostic[] {
    const result: Diagnostic[] = [];
    this.diagnostics.forEach(diagnostics => {
      result.push(...diagnostics);
    });
    return result.sort((a, b) => b.timestamp - a.timestamp);
  }

  getByCategory(category: DiagnosticCategory): Diagnostic[] {
    return this.diagnostics.get(category) || [];
  }

  hasErrors(): boolean {
    return this.getAll().some(d => d.severity === "error");
  }

  toSocketMessage(diagnostic: Diagnostic): DiagnosticSocketMessage {
    return {
      type: "diagnostic",
      diagnostic: {
        ...diagnostic,
        stack: process.env.NODE_ENV === "development" ? diagnostic.stack : undefined
      }
    };
  }

  toClearSocketMessage(category?: DiagnosticCategory): DiagnosticSocketMessage {
    return {
      type: "clear",
      category
    };
  }
}

export const globalDiagnosticManager = new DiagnosticManager();

export function createDiagnostic(
  category: DiagnosticCategory,
  severity: DiagnosticSeverity,
  message: string,
  options: Partial<Omit<Diagnostic, "category" | "severity" | "message" | "timestamp">> = {}
): Omit<Diagnostic, "timestamp"> {
  return {
    id: `diag-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    category,
    severity,
    message,
    ...options
  };
}

export function createStartupError(
  message: string,
  options: Partial<Omit<Diagnostic, "category" | "severity" | "message" | "timestamp">> = {}
): Omit<Diagnostic, "timestamp"> {
  return createDiagnostic("startup", "error", message, {
    suggestion: "检查配置文件是否正确，必要时查看文档。",
    ...options
  });
}

export function createConfigError(
  message: string,
  options: Partial<Omit<Diagnostic, "category" | "severity" | "message" | "timestamp">> = {}
): Omit<Diagnostic, "timestamp"> {
  return createDiagnostic("config", "error", message, {
    suggestion: "查看 observablehq.config.ts 配置文件。",
    ...options
  });
}

export function createDependencyError(
  message: string,
  options: Partial<Omit<Diagnostic, "category" | "severity" | "message" | "timestamp">> = {}
): Omit<Diagnostic, "timestamp"> {
  return createDiagnostic("dependency", "error", message, {
    suggestion: "检查 package.json 中的依赖配置，运行 npm install 确保所有依赖已安装。",
    ...options
  });
}

export function createPageError(
  message: string,
  options: Partial<Omit<Diagnostic, "category" | "severity" | "message" | "timestamp">> = {}
): Omit<Diagnostic, "timestamp"> {
  return createDiagnostic("page", "error", message, {
    suggestion: "检查页面代码语法和引用是否正确。",
    ...options
  });
}

export function createHotReloadError(
  message: string,
  options: Partial<Omit<Diagnostic, "category" | "severity" | "message" | "timestamp">> = {}
): Omit<Diagnostic, "timestamp"> {
  return createDiagnostic("hot-reload", "error", message, {
    suggestion: "保存文件后检查代码是否有语法错误。",
    ...options
  });
}

export function createModuleLoadError(
  message: string,
  options: Partial<Omit<Diagnostic, "category" | "severity" | "message" | "timestamp">> = {}
): Omit<Diagnostic, "timestamp"> {
  return createDiagnostic("module-load", "error", message, {
    suggestion: "检查模块路径和导入语句是否正确。",
    ...options
  });
}

export function createStyleInjectError(
  message: string,
  options: Partial<Omit<Diagnostic, "category" | "severity" | "message" | "timestamp">> = {}
): Omit<Diagnostic, "timestamp"> {
  return createDiagnostic("style-inject", "error", message, {
    suggestion: "检查样式文件路径和 CSS 语法是否正确。",
    ...options
  });
}

export function createRuntimeError(
  message: string,
  options: Partial<Omit<Diagnostic, "category" | "severity" | "message" | "timestamp">> = {}
): Omit<Diagnostic, "timestamp"> {
  return createDiagnostic("runtime", "error", message, {
    suggestion: "检查代码运行时逻辑和变量引用。",
    ...options
  });
}

export function formatDiagnostic(diagnostic: Diagnostic): string {
  const timestamp = new Date(diagnostic.timestamp).toISOString();
  const prefix = `[${diagnostic.severity.toUpperCase()}] [${diagnostic.category}]`;
  let result = `${prefix} ${diagnostic.message}`;

  if (diagnostic.location) {
    result += `\n  Location: ${diagnostic.location.file || diagnostic.location.path || "unknown"}`;
    if (diagnostic.location.line !== undefined) {
      result += `:${diagnostic.location.line}`;
      if (diagnostic.location.column !== undefined) {
        result += `:${diagnostic.location.column}`;
      }
    }
  }

  if (diagnostic.details) {
    result += `\n  Details: ${diagnostic.details}`;
  }

  if (diagnostic.suggestion) {
    result += `\n  Suggestion: ${diagnostic.suggestion}`;
  }

  if (diagnostic.stack && process.env.NODE_ENV === "development") {
    result += `\n  Stack: ${diagnostic.stack}`;
  }

  result += `\n  Time: ${timestamp}`;
  return result;
}
