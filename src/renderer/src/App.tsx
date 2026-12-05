import { useState } from 'react';

// Giao diện khung khởi đầu chuẩn ngữ nghĩa của GraphLint
export function App(): JSX.Element {
  const [isDark, setIsDark] = useState<boolean>(true);

  // Chuyển đổi qua lại giữa giao diện Dark-first và Light Mode
  const handleToggleTheme = (): void => {
    const nextDark = !isDark;
    document.documentElement.classList.toggle('dark', nextDark);
    setIsDark(nextDark);
  };

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="brand-title">
          <span>GraphLint</span>
          <span className="brand-badge">MVP</span>
        </div>
        <button
          type="button"
          className="theme-toggle"
          onClick={handleToggleTheme}
          aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
        >
          {isDark ? 'Dark Mode' : 'Light Mode'}
        </button>
      </header>

      <main className="workspace-stage">
        <section className="welcome-panel" aria-labelledby="welcome-heading">
          <h1 id="welcome-heading">Phân tích kiến trúc và phụ thuộc cục bộ</h1>
          <p>
            Khung ứng dụng Electron và React đã sẵn sàng. Các mô-đun kết nối cơ sở dữ liệu,
            quét AST trên Worker và bản đồ đồ thị Cytoscape.js sẽ được tích hợp ở các bước tiếp theo.
          </p>
          <span className="mono-hint">Electron Sandbox • TypeScript • React • MongoDB</span>
        </section>
      </main>

      <footer className="status-bar">
        <span>Sẵn sàng</span>
        <span>Theme: {isDark ? 'Technical Dark' : 'Light'}</span>
      </footer>
    </div>
  );
}

export default App;
