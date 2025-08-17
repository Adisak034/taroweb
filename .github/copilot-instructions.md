# AI Coding Agent Instructions for Tarot Prediction System

## Project Overview
This is a Thai-language tarot prediction web application that integrates AI-powered fortune telling with camera-based palm reading. The system uses a dual-process architecture combining n8n workflow automation with a Node.js web server to deliver real-time tarot predictions.

### Core Technology Stack
- **Backend**: Node.js + Express.js server (port 8080)
- **Workflow Engine**: n8n automation platform (port 5678)  
- **Frontend**: Vanilla HTML/CSS/JavaScript with Thai language support
- **Communication**: Server-Sent Events (SSE) for real-time updates
- **Image Processing**: Camera API with base64 encoding for palm reading

## Architecture & Components

### 1. Process Management (`start.js`)
- **Purpose**: Orchestrates dual-process system spawning both n8n and web server
- **Key Features**: 
  - Concurrent process spawning with 5-second startup delay
  - Graceful shutdown handling with SIGINT/SIGTERM
  - Environment variable management for n8n configuration
- **Critical Code Pattern**: Uses `spawn()` to launch both processes independently

### 2. Main Server (`server.js`)
- **Purpose**: Express.js application handling webhooks, SSE, and API endpoints
- **Key Endpoints**:
  - `POST /webhook` - Receives n8n prediction data
  - `GET /api/stream` - SSE endpoint for real-time updates
  - `POST /submit-form` - Form submission relay to n8n
  - `GET /api/data` - Retrieves stored prediction data
- **Data Flow**: In-memory storage with broadcast to all SSE clients
- **Integration**: Forwards form data to n8n via HTTP POST

### 3. Camera-Enabled Form (`web/form.html`)
- **Purpose**: Thai-language interface for capturing palm images and questions
- **Key Features**:
  - Camera API integration with environment camera preference
  - Base64 image encoding and canvas manipulation
  - Form validation requiring both question and captured image
  - Responsive design with mobile-first approach
- **Critical Workflow**: Camera → Capture → Preview → Submit to n8n

### 4. Real-time Display (`web/index.html`)
- **Purpose**: Live prediction display with SSE connection
- **Key Features**:
  - Server-Sent Events for real-time updates
  - Audio notification system for new predictions
  - TTS features removed (previously commented out, now cleaned up)
  - Connection status monitoring with auto-reconnection
  - Debug logging for troubleshooting data loading issues
- **Data Handling**: JSON parsing of prediction data with HTML rendering
- **JavaScript Debugging**: Enhanced logging in `loadExistingData()` and `displayPrediction()` functions

## Development Guidelines

### 1. Language Considerations
- **Primary Language**: Thai (ไทย) for all user-facing text
- **Code Comments**: Mix of English (technical) and Thai (user-facing)
- **Font**: Google Fonts Sarabun for Thai typography
- **Encoding**: UTF-8 throughout the application

### 2. n8n Integration Patterns
- **Webhook Reliability**: n8n webhooks work intermittently in test mode
- **Production Deployment**: Activate workflows in production for reliable webhooks
- **Error Handling**: Implement fallbacks for 404 responses from n8n
- **Data Format**: Expect JSON payloads with `topic`, `prediction`, and optional metadata
- **Network Configuration**: Use IP addresses instead of localhost for n8n HTTP requests (e.g., `192.168.x.x:8080`)
- **Connection Troubleshooting**: If n8n shows "service refused connection", check network accessibility and use machine IP

### 3. Camera API Best Practices
- **Browser Permissions**: Handle getUserMedia() permission errors gracefully
- **Mobile Support**: Use `facingMode: 'environment'` for rear camera preference
- **Image Quality**: JPEG compression at 0.8 quality for optimal balance
- **Stream Management**: Always stop camera tracks on cleanup

### 4. Server-Sent Events Implementation
- **Connection Management**: Auto-reconnection with 5-second delay on errors
- **Error Handling**: Display connection status and handle EventSource states
- **Data Broadcasting**: Send to all connected clients simultaneously
- **Cleanup**: Close EventSource on page unload

## File Structure & Responsibilities

```
taroweb/
├── start.js              # Process orchestrator - spawns n8n + web server
├── server.js             # Express app - webhooks, SSE, API endpoints
├── package.json          # Dependencies: n8n, express, cors, node-fetch
├── web/
│   ├── form.html         # Camera-enabled input form (Thai UI)
│   ├── index.html        # Real-time prediction display with SSE
│   └── test.html         # SSE connection testing page
├── .github/
│   └── copilot-instructions.md  # This file
└── README.md             # Docker documentation (legacy - system runs Node.js natively)
```

## Common Development Tasks

### 1. Adding New API Endpoints
- Follow Express.js patterns in `server.js`
- Include CORS headers for browser compatibility  
- Implement error handling with try-catch blocks
- Log requests for debugging purposes

### 2. Modifying n8n Integration
- Update webhook endpoints in `server.js`
- Test with n8n workflow execution (not just test mode)
- Handle JSON data parsing and validation
- Maintain backward compatibility with existing workflows

### 3. Frontend Enhancements
- Use Sarabun font for Thai text consistency
- Implement responsive design with CSS Grid/Flexbox
- Follow existing color scheme (purple/blue gradients)
- Preserve Thai language throughout UI elements

### 4. Camera Feature Updates
- Test across different browsers and devices
- Handle permission denied scenarios gracefully
- Optimize image size and quality for n8n processing
- Maintain mobile-first responsive design

## Environment & Deployment

### Development Setup
```bash
npm install                 # Install dependencies
npm start                  # Start both n8n and web server
```

**Note**: This system runs Node.js natively, not Docker (despite README.md mentioning Docker setup)

### Port Configuration
- **Web Server**: 8080 (configurable via PORT env var)
- **n8n Platform**: 5678 (standard n8n port)
- **Development**: Both processes start automatically via start.js

### Environment Variables
- `N8N_HOST`: n8n server URL (default: http://localhost:5678)
- `PORT`: Web server port (default: 8080)
- Configure n8n webhooks to match server endpoints

## Troubleshooting Guide

### n8n Webhook Issues
- **404 Errors**: Activate workflows in n8n production mode
- **Test Mode Limitation**: Webhooks only work once per "Execute" button press
- **Connection Problems**: Check n8n server status on port 5678
- **localhost Connection Issues**: n8n may not resolve localhost properly - use IP address instead (e.g., `http://192.168.0.101:8080` instead of `http://localhost:8080`)
- **Network Isolation**: If n8n runs in different environment, ensure proper network access to web server

### Camera API Problems
- **Permission Denied**: Guide users to enable camera permissions
- **Mobile Issues**: Test `facingMode` settings for different devices
- **Stream Cleanup**: Ensure proper track stopping to prevent resource leaks

### SSE Connection Issues
- **Auto-reconnection**: Built-in 5-second retry mechanism
- **Browser Compatibility**: Test across Chrome, Safari, Firefox
- **Connection Status**: Monitor EventSource readyState property
- **Testing Page**: Use `/test.html` for debugging SSE connections

### Index Page Data Loading Issues
- **Debug Console**: Check browser console for `loadExistingData()` and `displayPrediction()` logs
- **API Connectivity**: Verify `/api/data` endpoint returns data with status 200
- **TTS Removal**: Speech controls have been removed but audio notifications remain active
- **Cache Issues**: Clear browser cache if JavaScript changes don't apply

## Code Style & Patterns

### JavaScript Conventions
- Use `async/await` for asynchronous operations
- Implement proper error handling with try-catch blocks
- Follow camelCase for variables, kebab-case for HTML/CSS
- Comment complex Thai text processing logic

### HTML/CSS Standards
- Mobile-first responsive design approach
- Use semantic HTML5 elements
- Implement CSS Grid for layout, Flexbox for components
- Thai typography with appropriate line-height and spacing

### API Response Patterns
```javascript
// Success Response
{ "status": "success", "data": {...}, "timestamp": "..." }

// Error Response  
{ "status": "error", "message": "...", "code": 400 }
```

This system combines traditional tarot fortune telling with modern web technologies, creating an immersive Thai-language experience for users seeking AI-powered predictions through palm reading and camera interaction.
