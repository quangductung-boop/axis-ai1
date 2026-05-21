// ============================================================
// Security Service — Prevents F12, Right-Click, and DevTools Inspection
// ============================================================

export function initSecurity() {
  // Only activate strict deterrents in production to not hinder development
  const isProd = import.meta.env.PROD;

  // 1. Disable Right-click context menu
  document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  // 2. Disable F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C, Ctrl+U, Ctrl+S
  document.addEventListener('keydown', (e) => {
    // F12
    if (e.key === 'F12') {
      e.preventDefault();
      return false;
    }

    // Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C
    if (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C' || e.key === 'i' || e.key === 'j' || e.key === 'c')) {
      e.preventDefault();
      return false;
    }

    // Ctrl+U (View Source)
    if (e.ctrlKey && (e.key === 'U' || e.key === 'u')) {
      e.preventDefault();
      return false;
    }

    // Ctrl+S (Save Page)
    if (e.ctrlKey && (e.key === 'S' || e.key === 's')) {
      e.preventDefault();
      return false;
    }
  });

  if (isProd) {
    // 3. Prevent dragging images/elements to see details or inspect
    document.addEventListener('dragstart', (e) => {
      e.preventDefault();
    });

    // 4. Debugger Protection Loop
    // This pauses the browser's execution instantly if the user somehow forces the DevTools open.
    const devToolsChecker = function () {
      function check(fn) {
        if (('' + fn / fn).length !== 1 || fn % 20 === 0) {
          (function () {}.constructor('debugger')());
        } else {
          (function () {}.constructor('debugger')());
        }
        check(++fn);
      }
      try {
        check(0);
      } catch (err) {}
    };

    // Run debugger loop periodically
    setInterval(() => {
      devToolsChecker();
    }, 1000);

    // 5. Advanced DevTools Detection using console and performance checks
    let devtoolsOpen = false;
    const threshold = 160;

    setInterval(() => {
      const widthThreshold = window.outerWidth - window.innerWidth > threshold;
      const heightThreshold = window.outerHeight - window.innerHeight > threshold;

      if (widthThreshold || heightThreshold) {
        if (!devtoolsOpen) {
          devtoolsOpen = true;
          document.body.innerHTML = `
            <div style="
              display: flex; 
              flex-direction: column; 
              align-items: center; 
              justify-content: center; 
              height: 100vh; 
              background: #121212; 
              color: #ececec; 
              font-family: 'Inter', sans-serif;
              text-align: center;
              padding: 24px;
            ">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              <h1 style="font-size: 22px; font-weight: 600; margin: 16px 0 8px; color: #f87171;">Hành vi không được phép</h1>
              <p style="font-size: 14px; color: #a8a8a8; max-width: 400px; line-height: 1.5;">
                Hệ thống bảo mật của AXIS AI đã phát hiện công cụ nhà phát triển (DevTools). Để bảo mật thông tin, trang web này tạm thời khóa quyền truy cập.
              </p>
            </div>
          `;
        }
      }
    }, 1000);

    // 6. Anti-Console injection
    // Override console methods to clear instantly if used
    const noop = () => {};
    console.log = noop;
    console.info = noop;
    console.warn = noop;
    console.error = noop;
    console.clear();
  }
}
