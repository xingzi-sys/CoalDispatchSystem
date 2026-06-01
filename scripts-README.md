# Service Management Scripts

## Scripts

| File | Description |
|------|-------------|
| `start.bat` | Interactive management menu |
| `quick-start.bat` | Quick start all services and open browser |
| `stop.bat` | Quick stop all services |

## Usage

### Quick Start (Recommended)
Double-click `quick-start.bat` to start all services and open browser.

### Interactive Menu
Double-click `start.bat` to open management menu:

```
1. Start All Services
2. Stop All Services
3. Restart All Services
4. Start Mock Service Only
5. Start Frontend Service Only
6. Stop Mock Service Only
7. Stop Frontend Service Only
8. Check Service Status
9. Exit
```

### Quick Stop
Double-click `stop.bat` to stop all services.

## Service URLs

- **Mock Service**: http://localhost:3001
- **Frontend Service**: http://localhost:5173

## Manual Commands

```bash
# Start Mock Service
cd mock-server
npm start

# Start Frontend (in new terminal)
cd frontend
npm run dev

# Stop: Press Ctrl + C in each terminal
```
