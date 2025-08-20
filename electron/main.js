const { app, BrowserWindow } = require("electron");
const path = require("path");

const isDev = !app.isPackaged; // true in dev mode, false in build

function createWindow() {
  const win = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
    },
  });

  if (isDev) {
    // ✅ Load Vite dev server
    win.loadURL("http://localhost:5173");
    win.webContents.openDevTools(); // optional, for debugging
  } else {
    // ✅ Load production build
    win.loadFile(path.join(__dirname, "../renderer/dist/index.html"));
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
