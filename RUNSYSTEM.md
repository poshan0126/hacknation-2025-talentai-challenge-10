# TalentAI Development Environment - Run System Guide

## 🚀 Quick Start

The simplest way to run the entire TalentAI system:

```bash
# Start all services locally
./start-dev

# Check status
./status-dev

# Stop when done
./stop-dev
```

## 📋 Prerequisites

### Required Software
- **Node.js** (v16+) - For frontend applications
- **Python** (3.8+) - For backend services
- **npm** - JavaScript package manager
- **pip** - Python package manager

### Optional for Public Access
- **ngrok** - For public tunneling
- **ngrok account** - Get auth token from [ngrok dashboard](https://dashboard.ngrok.com)

## 🏗️ System Architecture

TalentAI consists of 4 main services:

| Service | Port | Technology | Purpose |
|---------|------|------------|---------|
| **Candidate Backend** | 8001 | FastAPI + Python | API for candidate operations |
| **Recruiter Backend** | 8002 | FastAPI + Python | API for recruiter operations |
| **Candidate Frontend** | 5173 | React + Vite | Candidate dashboard UI |
| **Recruiter Frontend** | 5174 | Next.js | Recruiter dashboard UI |

## 🎮 Development Scripts

### Core Scripts

#### `./start-dev` - Start All Services
- Automatically kills conflicting processes on required ports
- Starts all 4 services with proper environment variables
- Creates logs in `logs/` directory
- Saves process IDs for clean shutdown

**What it does:**
1. Checks project structure
2. Cleans up existing processes on ports 8001, 8002, 5173, 5174
3. Starts backend services with SQLite databases in `data/` folder
4. Starts frontend services with proper port configuration
5. Displays access URLs and service status

#### `./stop-dev` - Stop All Services
- Gracefully stops all services using saved PIDs
- Cleans up any remaining processes on required ports
- Removes PID and log files

#### `./status-dev` - Check System Status
- Shows running status of each service
- Displays port availability
- Shows access URLs for running services
- Displays log file information

### Ngrok Scripts (Public Access)

#### `./start-ngrok` - Start with Public Tunnels
- First runs `./start-dev` to start all services locally
- Creates ngrok tunnels for both backend APIs
- Provides public URLs for external access

**Requirements:**
```bash
# Install ngrok
brew install ngrok  # macOS
# or download from https://ngrok.com/download

# Authenticate (get token from ngrok dashboard)
ngrok authtoken <your-token>
```

#### `./stop-ngrok` - Stop Everything
- Stops ngrok tunnels
- Runs `./stop-dev` to stop all services

## 📊 Access Points

### Local Development (after `./start-dev`)
- **Candidate Portal:** http://localhost:5173
- **Recruiter Portal:** http://localhost:5174
- **Candidate API Docs:** http://localhost:8001/docs
- **Recruiter API Docs:** http://localhost:8002/docs

### Public Access (after `./start-ngrok`)
- **Local access:** Same as above
- **Public APIs:** Check ngrok dashboard at http://localhost:4040 and http://localhost:4041
- **Share public URLs** with team members or clients

## 🗂️ File Structure

```
project-root/
├── start-dev*              # Start all services locally
├── stop-dev*               # Stop all services
├── status-dev*             # Check service status
├── start-ngrok*            # Start with public tunnels
├── stop-ngrok*             # Stop everything including tunnels
├── logs/                   # Service logs and PID files
│   ├── candidate-backend.log
│   ├── candidate-backend.pid
│   ├── recruiter-backend.log
│   ├── recruiter-backend.pid
│   ├── candidate-frontend.log
│   ├── candidate-frontend.pid
│   ├── recruiter-frontend.log
│   └── recruiter-frontend.pid
├── data/                   # SQLite databases
│   ├── talentai.db         # Candidate data
│   └── recruiter_talentai.db # Recruiter data
├── candidate-backend/      # FastAPI candidate service
├── recruiter-backend/      # FastAPI recruiter service
├── candidate-frontend/     # React candidate UI
└── recruiter-frontend/     # Next.js recruiter UI
```

## 🔧 Troubleshooting

### Common Issues

#### Port Conflicts
```bash
# Check what's using a port
lsof -i :8001

# Kill process on specific port
lsof -ti:8001 | xargs kill -9
```

#### Services Won't Start
```bash
# Check logs for errors
tail -f logs/candidate-backend.log

# Verify dependencies
cd candidate-backend && pip list
cd candidate-frontend && npm list
```

#### Database Issues
```bash
# Check database files exist
ls -la data/

# Recreate if needed (will lose data)
rm data/*.db
./start-dev  # Databases will be recreated
```

### Log Analysis
```bash
# View real-time logs
tail -f logs/candidate-backend.log
tail -f logs/candidate-frontend.log

# View all logs together
tail -f logs/*.log

# Search for errors
grep -i error logs/*.log
```

## 🚦 Development Workflow

### Daily Development
1. **Start:** `./start-dev`
2. **Develop:** Code in your IDE
3. **Monitor:** `./status-dev` or check logs
4. **Test:** Access services via browser
5. **Stop:** `./stop-dev`

### Team Collaboration
1. **Start with sharing:** `./start-ngrok`
2. **Share URLs:** Send ngrok URLs to team
3. **Develop:** Services auto-reload on changes
4. **Stop:** `./stop-ngrok`

### Production Testing
1. **Build frontend:** `cd candidate-frontend && npm run build`
2. **Build frontend:** `cd recruiter-frontend && npm run build`
3. **Test APIs:** Use production database settings

## 🔍 Monitoring

### Service Health
```bash
# Quick status check
./status-dev

# Detailed health check
curl http://localhost:8001/health
curl http://localhost:8002/health
```

### Performance Monitoring
```bash
# Monitor resource usage
top -p $(cat logs/*.pid | tr '\n' ',')

# Monitor network connections
netstat -tulpn | grep -E ':(8001|8002|5173|5174)'
```

## 🎯 Best Practices

### Development
- Always use `./start-dev` instead of starting services manually
- Check `./status-dev` when things aren't working
- Monitor logs when developing new features
- Use `./stop-dev` for clean shutdown

### Team Collaboration
- Use `./start-ngrok` for demos and testing
- Share ngrok URLs instead of asking team to run locally
- Always `./stop-ngrok` to avoid leaving tunnels open

### Debugging
- Check service status first: `./status-dev`
- Review logs: `tail -f logs/<service>.log`
- Verify databases exist in `data/` folder
- Ensure ports aren't blocked by firewall

## 📞 Support

If you encounter issues:

1. **Check Status:** `./status-dev`
2. **Check Logs:** `tail -f logs/*.log`
3. **Clean Restart:** `./stop-dev && ./start-dev`
4. **Verify Setup:** Ensure all prerequisites are installed

---

**Happy Coding! 🎉**

The TalentAI development environment is designed to be simple, reliable, and professional. These scripts handle all the complexity so you can focus on building amazing features.