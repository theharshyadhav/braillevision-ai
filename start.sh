#!/bin/bash
echo "🚀 Starting BrailleVision AI..."

# Start backend in background
cd backend
source venv/bin/activate
python main.py &
BACKEND_PID=$!
echo "✅ Backend started (PID: $BACKEND_PID)"

# Start frontend
cd ../frontend
npm run dev &
FRONTEND_PID=$!
echo "✅ Frontend started (PID: $FRONTEND_PID)"

echo ""
echo "🌐 Frontend: http://localhost:3000"
echo "🔌 Backend:  http://localhost:8000"
echo "Press Ctrl+C to stop both servers"

# Wait and handle Ctrl+C
trap "kill $BACKEND_PID $FRONTEND_PID; echo 'Stopped.'" SIGINT
wait
