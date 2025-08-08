---
sidebar_position: 1
---

# Machine Booking Grid Documentation

Welcome to the **Machine Booking Grid** documentation! This system provides a web-based machine booking interface for fitness classes, similar to an airplane seat selection system.

## Overview

The Machine Booking Grid is a full-stack web application that allows users to:

- **View Available Machines**: Interactive 5x5 grid showing real-time machine availability
- **Lock Machines**: Reserve machines for 2 minutes while deciding
- **Book Machines**: Confirm reservations with race condition protection
- **Real-time Updates**: See changes from other users instantly

## Key Features

- ⚡ **Real-time Status Updates**: Machines show as Available (green), Locked (yellow), or Booked (red)
- 🔒 **2-minute Lock System**: Selected machines are temporarily reserved
- 📱 **Mobile Responsive**: Works seamlessly on desktop, tablet, and mobile devices
- 🛡️ **Race Condition Protection**: Backend prevents conflicts when multiple users select the same machine
- 🔄 **Auto-refresh**: Polls for updates every 2 seconds
- 🎯 **Embeddable**: Designed to work as a webview or iframe

## Technology Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL
- **Development**: Docker Compose for local setup
- **Documentation**: Docusaurus

## Quick Start

Get the system running in under 5 minutes:

### Prerequisites

- [Node.js](https://nodejs.org/en/download/) version 18+ and npm
- [Docker](https://www.docker.com/get-started) and Docker Compose (recommended)

### Option 1: Docker Compose (Recommended)

```bash
# Clone and start the application
docker-compose up --build
```

Access the application:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Documentation**: http://localhost:3002

### Option 2: Local Development

```bash
# Install dependencies
npm install

# Start all services
npm run dev:all
```

## What's Next?

- 📖 **[Getting Started](./getting-started)** - Detailed setup instructions
- 🏗️ **[Architecture](./architecture)** - System design and components
- 🔌 **[API Reference](./api)** - Complete API documentation
- 💻 **[Frontend Guide](./frontend)** - React components and hooks
- ⚙️ **[Backend Guide](./backend)** - Express server and database
- 🚀 **[Deployment](./deployment)** - Production deployment guide
