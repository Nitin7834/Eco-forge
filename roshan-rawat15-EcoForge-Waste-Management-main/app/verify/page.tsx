'use client'
import { useState } from 'react'
import { Upload, CheckCircle, XCircle, Loader } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GoogleGenerativeAI } from "@google/generative-ai";
import { toast } from 'react-hot-toast'

const geminiApiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY?.trim();

export default function VerifyWastePage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [verificationStatus, setVerificationStatus] = useState<'idle' | 'verifying' | 'success' | 'failure'>('idle');
  const [verificationResult, setVerificationResult] = useState<{
    wasteType: string;
    quantity: string;
    confidence: number;
  } | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      // Validate file type and size
      if (!selectedFile.type.match('image.*')) {
        toast.error('Please upload an image file');
        return;
      }
      if (selectedFile.size > 10 * 1024 * 1024) { // 10MB limit
        toast.error('Image size should be less than 10MB');
        return;
      }
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreview(e.target?.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const readFileAsBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleVerify = async () => {
    if (!file) {
      toast.error('Please upload an image first');
      return;
    }

    if (!geminiApiKey) {
      toast.error('Gemini API is not properly configured');
      return;
    }

    setVerificationStatus('verifying');
    
    try {
      const genAI = new GoogleGenerativeAI(geminiApiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const base64Data = await readFileAsBase64(file);
      const imagePart = {
        inlineData: {
          data: base64Data.split(',')[1],
          mimeType: file.type,
        },
      };

      // Very strict prompt to get consistent JSON response
      const prompt = `Analyze this waste image and provide ONLY a pure JSON response with these exact fields:
{
  "wasteType": "plastic|paper|glass|metal|organic",
  "quantity": "number with unit (e.g. '2 kg', '5 pieces')",
  "confidence": 0.0-1.0
}

RULES:
1. Respond ONLY with the JSON object
2. DO NOT include any markdown formatting (no \`\`\`json)
3. wasteType must be one of: plastic, paper, glass, metal, or organic
4. quantity must include both number and unit
5. confidence must be between 0 and 1

Example valid response:
{"wasteType":"plastic","quantity":"3 kg","confidence":0.85}`;

      const result = await model.generateContent([prompt, imagePart]);
      const response = await result.response;
      const text = response.text();
      
      try {
        // Clean the response text
        let jsonString = text.trim();
        
        // Remove markdown code blocks if present
        jsonString = jsonString.replace(/^```(json)?|```$/g, '').trim();
        
        // Extract JSON from the response (handles cases where Gemini adds extra text)
        const jsonMatch = jsonString.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
          throw new Error('No JSON found in response');
        }
        jsonString = jsonMatch[0];

        // Parse the JSON
        const parsedResult = JSON.parse(jsonString);
        
        // Validate the response
        const wasteTypes = ['plastic', 'paper', 'glass', 'metal', 'organic'];
        const normalizedResult = {
          wasteType: wasteTypes.includes(parsedResult.wasteType?.toLowerCase()) 
            ? parsedResult.wasteType.toLowerCase()
            : 'unknown',
          quantity: parsedResult.quantity || 'unknown',
          confidence: Math.min(Math.max(parsedResult.confidence || 0, 0), 1)
        };

        if (normalizedResult.wasteType === 'unknown' || normalizedResult.quantity === 'unknown') {
          throw new Error('Invalid waste type or quantity');
        }

        setVerificationResult(normalizedResult);
        setVerificationStatus('success');
        toast.success('Waste verified successfully!');
      } catch (parseError) {
        console.error('Failed to parse response:', text, parseError);
        toast.error(`Verification failed. Please try again with a clearer image.`);
        setVerificationStatus('failure');
      }
    } catch (error) {
      console.error('Verification error:', error);
      toast.error('Failed to verify waste. Please try again.');
      setVerificationStatus('failure');
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-8 text-gray-800">Verify Waste Collection</h1>
      
      <div className="bg-white p-8 rounded-2xl shadow-lg mb-8">
        <div className="mb-8">
          <label htmlFor="waste-image" className="block text-lg font-medium text-gray-700 mb-2">
            Upload Waste Image
          </label>
          <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-xl hover:border-green-500 transition-colors duration-300">
            <div className="space-y-1 text-center">
              <Upload className="mx-auto h-12 w-12 text-gray-400" />
              <div className="flex text-sm text-gray-600">
                <label
                  htmlFor="waste-image"
                  className="relative cursor-pointer bg-white rounded-md font-medium text-green-600 hover:text-green-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-green-500"
                >
                  <span>Upload a file</span>
                  <input 
                    id="waste-image" 
                    name="waste-image" 
                    type="file" 
                    className="sr-only" 
                    onChange={handleFileChange} 
                    accept="image/*" 
                  />
                </label>
                <p className="pl-1">or drag and drop</p>
              </div>
              <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
            </div>
          </div>
        </div>
        
        {preview && (
          <div className="mt-4 mb-8">
            <img src={preview} alt="Waste preview" className="max-w-full h-auto rounded-xl shadow-md" />
          </div>
        )}
        
        <Button 
          onClick={handleVerify} 
          className="w-full mb-8 bg-blue-600 hover:bg-blue-700 text-white py-3 text-lg rounded-xl transition-colors duration-300" 
          disabled={!file || verificationStatus === 'verifying'}
        >
          {verificationStatus === 'verifying' ? (
            <>
              <Loader className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" />
              Verifying...
            </>
          ) : 'Verify Waste'}
        </Button>

        {verificationStatus === 'success' && verificationResult && (
          <div className="bg-green-50 border-l-4 border-green-400 p-4 rounded-r-xl">
            <div className="flex items-center">
              <CheckCircle className="h-6 w-6 text-green-400 mr-3" />
              <div>
                <h3 className="text-lg font-medium text-green-800">Verification Successful</h3>
                <div className="mt-2 text-sm text-green-700">
                  <p>Waste Type: {verificationResult.wasteType}</p>
                  <p>Quantity: {verificationResult.quantity}</p>
                  <p>Confidence: {(verificationResult.confidence * 100).toFixed(2)}%</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {verificationStatus === 'failure' && (
          <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded-r-xl">
            <div className="flex items-center">
              <XCircle className="h-6 w-6 text-red-400 mr-3" />
              <div>
                <h3 className="text-lg font-medium text-red-800">Verification Failed</h3>
                <div className="mt-2 text-sm text-red-700">
                  <p>Failed to verify waste. Please try again.</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}