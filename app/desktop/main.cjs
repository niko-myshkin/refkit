// Refkit для Mac: окно Electron поверх локального сервера.
// Сервер поднимает служба macOS (scripts/launcher/build-launcher.sh), здесь только окно.
const { app, BrowserWindow, shell, dialog } = require('electron')

const URL = 'http://127.0.0.1:5173'
let win = null

// Одна копия: второй клик по иконке не открывает новое окно, а показывает это
if (!app.requestSingleInstanceLock()) app.exit(0)
app.on('second-instance', () => show())

function show() {
  if (!win) return createWindow()
  if (win.isMinimized()) win.restore()
  win.show()
  win.focus()
}

// Сервер мог ещё не подняться (сразу после входа в систему) — ждём до 30 с
async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(URL)).ok) return true } catch {}
    await new Promise((r) => setTimeout(r, 500))
  }
  return false
}

async function createWindow() {
  win = new BrowserWindow({ width: 1440, height: 900, minWidth: 800, minHeight: 560, backgroundColor: '#141414', show: false })
  win.on('closed', () => { win = null })
  win.once('ready-to-show', () => win.show())

  // Ссылки наружу — в обычный браузер, не внутри Refkit
  const external = (url) => !url.startsWith(URL)
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (external(url)) { shell.openExternal(url); return { action: 'deny' } }
    return { action: 'allow' }
  })
  win.webContents.on('will-navigate', (event, url) => {
    if (external(url)) { event.preventDefault(); shell.openExternal(url) }
  })

  if (!(await waitForServer())) {
    dialog.showErrorBox('Refkit не запустился', 'Сервер не отвечает. Подробности в ~/Library/Logs/Refkit.log')
    return app.quit()
  }
  win.loadURL(URL)
}

app.whenReady().then(createWindow)
// Mac: закрыл окно — приложение остаётся в доке, клик по иконке открывает окно снова
app.on('activate', () => show())
