from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from ultralytics import YOLO
from PIL import Image, ImageDraw, ImageFont
import io
import base64
from pdf2image import convert_from_bytes
from typing import List, Dict
import uvicorn
import time
from collections import defaultdict

app = FastAPI(title="Document Detection API")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load the YOLO model
MODEL_PATH = "/Users/hixie/Desktop/full-stack random/best.pt"
model = YOLO(MODEL_PATH)

# Confidence threshold for filtering detections
CONF_THRESHOLD = 0.5

def draw_bounding_boxes(image: Image.Image, detections: List[Dict]) -> Image.Image:
    """Draw bounding boxes on the image."""
    draw = ImageDraw.Draw(image)
    
    # Try to load a font, fallback to default if not available
    try:
        font = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 16)
    except:
        font = ImageFont.load_default()
    
    for detection in detections:
        bbox = detection["bbox"]
        label = detection["label"]
        confidence = detection["confidence"]
        
        x1, y1, x2, y2 = bbox
        
        # Draw rectangle
        draw.rectangle([x1, y1, x2, y2], outline="red", width=3)
        
        # Draw label with background
        label_text = f"{label} {confidence:.2f}"
        bbox_text = draw.textbbox((x1, y1 - 20), label_text, font=font)
        draw.rectangle(bbox_text, fill="red")
        draw.text((x1, y1 - 20), label_text, fill="white", font=font)
    
    return image

def image_to_base64(image: Image.Image) -> str:
    """Convert PIL Image to base64 string."""
    buffered = io.BytesIO()
    image.save(buffered, format="PNG")
    img_str = base64.b64encode(buffered.getvalue()).decode()
    return img_str

def process_image(image: Image.Image) -> tuple[List[Dict], Image.Image, tuple[int, int], float]:
    """Process a single image with YOLO model. Returns detections, annotated image, image dimensions, and inference time."""
    image_width, image_height = image.size
    
    # Time the inference
    inference_start = time.time()
    results = model(image)
    inference_time = (time.time() - inference_start) * 1000  # Convert to milliseconds
    
    detections = []
    annotated_image = image.copy()
    
    for result in results:
        boxes = result.boxes
        # Filter boxes by confidence threshold
        filtered_boxes = []
        for box in boxes:
            confidence = float(box.conf[0].cpu().numpy())
            if confidence >= CONF_THRESHOLD:
                filtered_boxes.append(box)
        
        # Process only filtered boxes
        for box in filtered_boxes:
            # Get bounding box coordinates
            x1, y1, x2, y2 = box.xyxy[0].cpu().numpy().tolist()
            
            # Get class label and confidence
            cls = int(box.cls[0].cpu().numpy())
            confidence = float(box.conf[0].cpu().numpy())
            
            # Get class name
            class_name = model.names[cls]
            
            # Convert bbox to x, y, width, height format (keep decimals for precision)
            x = float(x1)
            y = float(y1)
            width = float(x2 - x1)
            height = float(y2 - y1)
            area = width * height
            
            detections.append({
                "label": class_name,
                "bbox": [int(x1), int(y1), int(x2), int(y2)],  # Keep old format for drawing
                "bbox_new": {"x": x, "y": y, "width": width, "height": height},  # New format
                "area": area,
                "confidence": round(confidence, 2)
            })
    
    # Draw bounding boxes (only filtered detections will be drawn)
    annotated_image = draw_bounding_boxes(annotated_image, detections)
    
    return detections, annotated_image, (image_width, image_height), inference_time

@app.get("/")
def read_root():
    return {"message": "Document Detection API is running"}

@app.post("/detect")
async def detect_documents(files: List[UploadFile] = File(...)):
    """
    Process uploaded files (PDF, PNG, JPG) and detect signatures, stamps, QR codes.
    Accepts up to 20 files. Returns JSON with detections and base64 encoded images with bounding boxes.
    """
    try:
        # Limit to 20 files
        if len(files) > 20:
            raise HTTPException(
                status_code=400,
                detail="Maximum 20 files allowed per request"
            )
        
        # Start total timing
        total_start = time.time()
        
        # New format: grouped by file_name -> page_number
        formatted_output = {}
        # Old format: for frontend compatibility
        all_pages_data = []
        
        annotation_counter = 1
        
        # Metrics collection
        all_detections = []  # Store all detections for statistics
        total_pdf_conversion_time = 0
        total_inference_time = 0
        pages_processed = 0
        
        for file_idx, file in enumerate(files, start=1):
            # Read file content
            file_content = await file.read()
            file_extension = file.filename.split(".")[-1].lower() if "." in file.filename else ""
            file_name = file.filename or f"file_{file_idx}"
            
            # Initialize file in formatted output
            if file_name not in formatted_output:
                formatted_output[file_name] = {}
            
            # Process PDF
            if file_extension == "pdf":
                # Convert PDF pages to images (time this)
                pdf_start = time.time()
                pdf_images = convert_from_bytes(file_content, dpi=200)
                pdf_conversion_time = (time.time() - pdf_start) * 1000  # Convert to ms
                total_pdf_conversion_time += pdf_conversion_time
                
                for page_num, pdf_image in enumerate(pdf_images, start=1):
                    detections, annotated_image, (img_width, img_height), inference_time = process_image(pdf_image)
                    total_inference_time += inference_time
                    pages_processed += 1
                    all_detections.extend(detections)
                    
                    # Build new format annotations
                    annotations = []
                    for detection in detections:
                        annotation_key = f"annotation_{annotation_counter}"
                        annotations.append({
                            annotation_key: {
                                "category": detection["label"],
                                "bbox": detection["bbox_new"],
                                "area": detection["area"]
                            }
                        })
                        annotation_counter += 1
                    
                    page_key = f"page_{page_num}"
                    formatted_output[file_name][page_key] = {
                        "annotations": annotations,
                        "page_size": {
                            "width": img_width,
                            "height": img_height
                        }
                    }
                    
                    # Keep old format for frontend
                    old_format_detections = []
                    for detection in detections:
                        old_format_detections.append({
                            "label": detection["label"],
                            "bbox": detection["bbox"],
                            "confidence": detection["confidence"]
                        })
                    
                    all_pages_data.append({
                        "file_name": file_name,
                        "file_index": file_idx,
                        "page_number": page_num,
                        "image_with_boxes": image_to_base64(annotated_image),
                        "detections": old_format_detections
                    })
            
            # Process single image (PNG, JPG, JPEG)
            elif file_extension in ["png", "jpg", "jpeg"]:
                # Open image
                image = Image.open(io.BytesIO(file_content))
                # Convert to RGB if necessary
                if image.mode != "RGB":
                    image = image.convert("RGB")
                
                detections, annotated_image, (img_width, img_height), inference_time = process_image(image)
                total_inference_time += inference_time
                pages_processed += 1
                all_detections.extend(detections)
                
                # Build new format annotations
                annotations = []
                for detection in detections:
                    annotation_key = f"annotation_{annotation_counter}"
                    annotations.append({
                        annotation_key: {
                            "category": detection["label"],
                            "bbox": detection["bbox_new"],
                            "area": detection["area"]
                        }
                    })
                    annotation_counter += 1
                
                page_key = "page_1"
                formatted_output[file_name][page_key] = {
                    "annotations": annotations,
                    "page_size": {
                        "width": img_width,
                        "height": img_height
                    }
                }
                
                # Keep old format for frontend
                old_format_detections = []
                for detection in detections:
                    old_format_detections.append({
                        "label": detection["label"],
                        "bbox": detection["bbox"],
                        "confidence": detection["confidence"]
                    })
                
                all_pages_data.append({
                    "file_name": file_name,
                    "file_index": file_idx,
                    "page_number": 1,
                    "image_with_boxes": image_to_base64(annotated_image),
                    "detections": old_format_detections
                })
            
            else:
                raise HTTPException(
                    status_code=400,
                    detail=f"Unsupported file type: {file_extension}. Supported: PDF, PNG, JPG, JPEG"
                )
        
        # Calculate total processing time
        total_time = (time.time() - total_start) * 1000  # Convert to ms
        
        # Calculate detection statistics
        total_detections = len(all_detections)
        detection_by_category = defaultdict(int)
        confidences = []
        above_90 = 0
        above_80 = 0
        above_70 = 0
        
        for detection in all_detections:
            category = detection["label"]
            confidence = detection["confidence"]
            detection_by_category[category] += 1
            confidences.append(confidence)
            
            if confidence >= 0.9:
                above_90 += 1
            if confidence >= 0.8:
                above_80 += 1
            if confidence >= 0.7:
                above_70 += 1
        
        avg_confidence = sum(confidences) / len(confidences) if confidences else 0
        
        # Calculate per-page average time
        avg_time_per_page = total_time / pages_processed if pages_processed > 0 else 0
        
        # Build metrics
        metrics = {
            "pages_processed": pages_processed,
            "total_detections": total_detections,
            "avg_confidence": round(avg_confidence, 3),
            "detection_by_category": dict(detection_by_category),
            "confidence_distribution": {
                "above_90": above_90,
                "above_80": above_80,
                "above_70": above_70
            },
            "timing": {
                "pdf_conversion_ms": round(total_pdf_conversion_time, 2),
                "inference_ms": round(total_inference_time, 2),
                "total_ms": round(total_time, 2),
                "avg_per_page_ms": round(avg_time_per_page, 2)
            }
        }
        
        # Return both formats: new format for JSON download, old format for frontend display
        return JSONResponse(content={
            "formatted": formatted_output,  # New template format
            "pages": all_pages_data,  # Old format for frontend compatibility
            "metrics": metrics  # Metrics for dashboard
        })
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing files: {str(e)}")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)

