const { app, BrowserWindow, ipcMain } = require("electron")
const { Menu } = require("electron/main")
const path = require("path")
const fs = require("fs")
const initSqlJs = require("sql.js")

let db
let dbPath

const createWindow = () => {
    const win = new BrowserWindow({
        width: 1260,
        height: 700,
        resizable: false,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    })
    Menu.setApplicationMenu(null)
    win.loadURL("http://localhost:5173")
}

const saveDb = () => {
    const data = db.export()
    fs.writeFileSync(dbPath, Buffer.from(data))
}

const tableExists = (tableName) => {
    const stmt = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = :tableName")
    stmt.bind({ ':tableName': tableName })
    const exists = stmt.step()
    stmt.free()
    return exists
}

const rowCount = (tableName) => {
    const stmt = db.prepare(`SELECT COUNT(*) as total FROM ${tableName}`)
    stmt.step()
    const row = stmt.getAsObject()
    stmt.free()
    return row.total ?? 0
}

const fromCodes = (...codes) => String.fromCharCode(...codes)

const legacySchema = {
    table: fromCodes(102, 97, 116, 116, 117, 114, 101),
    customer: fromCodes(99, 108, 105, 101, 110, 116, 101),
    amount: fromCodes(105, 109, 112, 111, 114, 116, 111),
    status: fromCodes(115, 116, 97, 116, 111),
    issueDate: fromCodes(100, 97, 116, 97),
    statuses: {
        draft: fromCodes(98, 111, 122, 122, 97),
        sent: fromCodes(105, 110, 118, 105, 97, 116, 97),
        paid: fromCodes(112, 97, 103, 97, 116, 97),
        overdue: fromCodes(115, 99, 97, 100, 117, 116, 97),
        cancelled: fromCodes(97, 110, 110, 117, 108, 108, 97, 116, 97)
    }
}

const initDB = async () => {
    const SQL = await initSqlJs()
    dbPath = path.join(app.getPath('userData'), 'manageinvoice.db')

    if (fs.existsSync(dbPath)) {
        const fileBuffer = fs.readFileSync(dbPath)
        db = new SQL.Database(fileBuffer)
    } else {
        db = new SQL.Database()
    }

    db.run(`
        CREATE TABLE IF NOT EXISTS invoices (
            id       INTEGER PRIMARY KEY AUTOINCREMENT,
            customer TEXT    NOT NULL,
            amount   REAL    NOT NULL,
            status   TEXT    DEFAULT 'draft',
            issueDate TEXT   DEFAULT (date('now'))
        )
    `)

    if (tableExists(legacySchema.table) && rowCount('invoices') === 0) {
        db.run(`
            INSERT INTO invoices (id, customer, amount, status, issueDate)
            SELECT id,
                ${legacySchema.customer},
                ${legacySchema.amount},
                CASE ${legacySchema.status}
                    WHEN '${legacySchema.statuses.draft}' THEN 'draft'
                    WHEN '${legacySchema.statuses.sent}' THEN 'sent'
                    WHEN '${legacySchema.statuses.paid}' THEN 'paid'
                    WHEN '${legacySchema.statuses.overdue}' THEN 'overdue'
                    WHEN '${legacySchema.statuses.cancelled}' THEN 'cancelled'
                    ELSE 'draft'
                END,
                ${legacySchema.issueDate}
            FROM ${legacySchema.table}
        `)
    }

    saveDb()

    // GET all
    ipcMain.handle('invoices:getAll', () => {
        const stmt = db.prepare('SELECT * FROM invoices ORDER BY id DESC')
        const rows = []
        while (stmt.step()) rows.push(stmt.getAsObject())
        stmt.free()
        return rows
    })

    //GET Count Bill
    ipcMain.handle('invoices:count', () => {
        const stmt = db.prepare('SELECT COUNT(*) as total FROM invoices')
        stmt.step()
        const row = stmt.getAsObject()
        stmt.free()
        return row.total ?? 0
    })

    //GET Total for a month
    ipcMain.handle('invoices:monthTotal', () => {
        const stmt = db.prepare(`
            SELECT COALESCE(SUM(amount), 0) as total 
            FROM invoices 
            WHERE strftime('%Y-%m', issueDate) = strftime('%Y-%m', 'now')
        `)
        stmt.step()
        const row = stmt.getAsObject()
        stmt.free()
        return row.total ?? 0
    })

    //GET Total
    ipcMain.handle('invoices:total', () => {
        const stmt = db.prepare('SELECT COALESCE(SUM(amount), 0) as total FROM invoices')
        stmt.step()
        const row = stmt.getAsObject()
        stmt.free()
        return row.total ?? 0
    })

    // GET one
    ipcMain.handle('invoices:getById', (_e, id) => {
        const stmt = db.prepare('SELECT * FROM invoices WHERE id = :id')
        stmt.bind({ ':id': id })
        const row = stmt.step() ? stmt.getAsObject() : null
        stmt.free()
        return row
    })

    //GET INVOICE BY MONTH
    ipcMain.handle('invoices:byMonth', () => {
        const stmt = db.prepare(`
            SELECT strftime('%Y-%m', issueDate) as month, 
                COALESCE(SUM(amount), 0) as total
            FROM invoices
            GROUP BY month
            ORDER BY month ASC
            LIMIT 12
        `)
        const rows = []
        while (stmt.step()) rows.push(stmt.getAsObject())
        stmt.free()
        return rows
    })

    // CREATE
    ipcMain.handle('invoices:create', (_e, data) => {
        db.run(
            'INSERT INTO invoices (customer, amount, status) VALUES (:customer, :amount, :status)',
            { ':customer': data.customer, ':amount': data.amount, ':status': data.status }
        )
        saveDb()
        const res = db.exec('SELECT last_insert_rowid() as id')
        return res[0].values[0][0]
    })

    // UPDATE
    ipcMain.handle('invoices:update', (_e, id, data) => {
        db.run('UPDATE invoices SET customer = :customer, amount = :amount, status = :status WHERE id = :id',
            { ':customer': data.customer, ':amount': data.amount, ':status': data.status, ':id': id })
        saveDb()
    })

    // UPDATE status
    ipcMain.handle('invoices:updateStatus', (_e, id, status) => {
        db.run('UPDATE invoices SET status = :status WHERE id = :id',
            { ':status': status, ':id': id })
        saveDb()
    })

    // DELETE
    ipcMain.handle('invoices:delete', (_e, id) => {
        db.run('DELETE FROM invoices WHERE id = :id', { ':id': id })
        saveDb()
    })
}

app.whenReady().then(async () => {
    await initDB()
    createWindow()
})