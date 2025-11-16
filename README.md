# Document Detection Platform

A modern full-stack web application for detecting signatures, stamps, and QR codes in documents using a pre-trained YOLO model.

## Features

- 🎨 **Modern Dark UI**: Sleek startup-style design with glassmorphism effects
- 📄 **Multi-format Support**: Upload PDF, PNG, JPG, JPEG files
- 🔍 **AI Detection**: Automatic detection of signatures, stamps, and QR codes
- 📊 **Visual Results**: Images with bounding boxes drawn
- 📋 **JSON Export**: View detailed detection results in JSON format
- 🚀 **Fast Processing**: Efficient backend with FastAPI

## Project Structure

```
.
├── backend/          # FastAPI backend
│   ├── main.py      # Main API server
│   └── requirements.txt
├── frontend/        # Next.js frontend
│   ├── app/
│   │   ├── components/
│   │   ├── page.tsx
│   │   └── globals.css
│   └── package.json
└── best.pt          # Pre-trained YOLO model
```

## Setup Instructions

### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Install system dependencies for PDF processing (in main terminal, NOT in venv):**
   ```bash
   # macOS (run this in your main terminal, before creating venv)
   brew install poppler
   ```
   - **Ubuntu/Debian**: `sudo apt-get install poppler-utils`
   - **Windows**: Download poppler binaries and add to PATH
   
   ⚠️ **Important**: Install poppler in your main terminal (outside the venv), as it's a system-level dependency.

3. **Create a virtual environment (recommended):**
   ```bash
   python3 -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

4. **Upgrade pip (recommended):**
   ```bash
   pip install --upgrade pip
   ```

5. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

6. **Start the backend server:**
   ```bash
   python main.py
   ```
   
   Or using uvicorn directly:
   ```bash
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

   The API will be available at `http://localhost:8000`

### Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

   The frontend will be available at `http://localhost:3000`

## API Endpoints

### POST `/detect`

Upload a document for processing.

**Request:**
- Method: `POST`
- Content-Type: `multipart/form-data`
- Body: File upload (PDF, PNG, JPG, JPEG)

**Response:**
```json
{
  "pages": [
    {
      "page_number": 1,
      "image_with_boxes": "<base64_encoded_image>",
      "detections": [
        {
          "label": "signature",
          "bbox": [100, 200, 300, 400],
          "confidence": 0.94
        }
      ]
    }
  ]
}
```

## Usage

1. Start both backend and frontend servers
2. Open `http://localhost:3000` in your browser
3. Drag and drop or click to upload a PDF, PNG, or JPG file
4. Wait for processing (usually a few seconds)
5. View results with bounding boxes drawn on images
6. Expand/collapse pages and view JSON data

## Technologies

- **Backend**: FastAPI, Ultralytics YOLO, PIL, pdf2image
- **Frontend**: Next.js 14, React, TailwindCSS, TypeScript

## Notes

- The model file `best.pt` is already trained and should not be modified
- The backend processes PDFs by converting each page to an image
- All images are processed at 200 DPI for optimal quality
- Bounding boxes are drawn in red with labels and confidence scores

## Troubleshooting

- **Backend won't start**: Check that the model path in `main.py` is correct
- **PDF processing fails**: Ensure poppler is installed (see backend setup)
- **CORS errors**: Backend has CORS enabled for all origins in development
- **Port conflicts**: Change ports in `main.py` (backend) or `package.json` scripts (frontend)

