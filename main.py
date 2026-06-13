from fastapi import FastAPI, UploadFile, File
from pydantic import BaseModel
from transformers import DistilBertTokenizer, DistilBertForSequenceClassification
from fastapi.middleware.cors import CORSMiddleware
from pdf2image import convert_from_bytes
from docx import Document
from PIL import Image
import pytesseract
import torch
import torch.nn.functional as F
import io

# ✅ Set Tesseract Path (Windows)
pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

# ✅ Set Poppler Path (Windows)
POPPLER_PATH = r"C:\poppler\Library\bin"

app = FastAPI()

# ✅ Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ✅ Load Model
model = DistilBertForSequenceClassification.from_pretrained("approval_model")
tokenizer = DistilBertTokenizer.from_pretrained("approval_model")

class ClaimRequest(BaseModel):
    text: str


# ✅ Predict Endpoint
@app.post("/predict")
async def predict(data: ClaimRequest):

    if not data.text or data.text.strip() == "":
        return {
            "approved": False,
            "approval_probability": 0
        }

    inputs = tokenizer(
        data.text,
        return_tensors="pt",
        truncation=True,
        padding=True,
        max_length=128
    )

    outputs = model(**inputs)
    probs = F.softmax(outputs.logits, dim=1)

    approval_prob = probs[0][1].item()
    prediction = torch.argmax(outputs.logits, dim=1).item()

    return {
        "approved": bool(prediction),
        "approval_probability": round(approval_prob * 100, 2)
    }


# ✅ Upload + OCR Endpoint
@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):

    extracted_text = ""

    try:
        file_bytes = await file.read()

        filename = file.filename.lower()

        print("File received:", filename)

        # ✅ PDF Handling (Scanned + Text-based)
        if filename.endswith(".pdf"):

            images = convert_from_bytes(
                file_bytes,
                poppler_path=POPPLER_PATH
            )

            for img in images:
                text = pytesseract.image_to_string(img)
                extracted_text += text

        # ✅ DOCX Handling
        elif filename.endswith(".docx"):

            doc = Document(io.BytesIO(file_bytes))
            for para in doc.paragraphs:
                extracted_text += para.text + "\n"

        # ✅ Image Handling
        elif filename.endswith((".png", ".jpg", ".jpeg")):

            image = Image.open(io.BytesIO(file_bytes))
            extracted_text = pytesseract.image_to_string(image)

        print("Extracted length:", len(extracted_text))

    except Exception as e:
        print("OCR ERROR:", str(e))

    return {"extracted_text": extracted_text}