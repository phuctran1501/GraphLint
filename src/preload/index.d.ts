import type { GraphLintApi } from '@shared/ipc';

// Khai báo mở rộng kiểu toàn cục cho cửa sổ trình duyệt Electron Renderer
declare global {
  interface Window {
    graphlint: GraphLintApi;
  }
}

export {};
