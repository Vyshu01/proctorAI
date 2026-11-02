// FEATURE 9: student dashboard card to capture / upload the registered ID photo

import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, Upload, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { captureVideoFrame } from "@/lib/faceIdentity";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

const IdentityPhotoCard = () => {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);

  const savePhoto = async (blob: Blob, filename: string) => {
    setIsSaving(true);
    try {
      await api.auth.uploadPhoto(blob, filename);
      await refreshUser();
      toast({ title: "Identity photo saved", description: "This photo will be matched before every exam." });
    } catch (err: any) {
      toast({
        title: "Could not save photo",
        description: err.message || "Upload failed.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Attach the stream only after the <video> is on screen, then wait for a real frame.
  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (!cameraOn || !video || !stream) return;

    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;

    const markReady = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        setPreviewReady(true);
      }
    };

    video.addEventListener("loadedmetadata", markReady);
    video.addEventListener("playing", markReady);
    video.play().then(markReady).catch(() => {
      toast({
        title: "Camera preview blocked",
        description: "Click the preview once, or allow autoplay, then capture again.",
        variant: "destructive",
      });
    });

    return () => {
      video.removeEventListener("loadedmetadata", markReady);
      video.removeEventListener("playing", markReady);
    };
  }, [cameraOn, toast]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setPreviewReady(false);
      setCameraOn(true);
    } catch {
      toast({
        title: "Camera blocked",
        description: "Allow webcam access in the browser, or upload a photo file instead.",
        variant: "destructive",
      });
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setPreviewReady(false);
    setCameraOn(false);
  };

  const captureFromCamera = async () => {
    const blob = await captureVideoFrame(videoRef.current);
    if (!blob) {
      toast({
        title: "Capture failed",
        description: "Wait until your face appears in the preview, then click Capture photo.",
        variant: "destructive",
      });
      return;
    }
    await savePhoto(blob, "identity.jpg");
    stopCamera();
  };

  const onFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await savePhoto(file, file.name);
    event.target.value = "";
  };

  return (
    <div className="bg-card rounded-2xl border border-border p-4 sm:p-5 shadow-sm mb-6">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="w-24 h-24 rounded-xl overflow-hidden bg-muted border border-border shrink-0 flex items-center justify-center">
          {user?.photoUrl ? (
            <img src={user.photoUrl} alt="Registered identity" className="w-full h-full object-cover" />
          ) : (
            <UserCheck className="w-8 h-8 text-muted-foreground" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-semibold text-foreground">Identity photo (required to start exams)</h2>
          <p className="text-xs text-muted-foreground mt-1">
            Capture a clear, front-facing photo. At exam start your live webcam is matched against this image.
          </p>
          <div className="flex flex-wrap gap-2 mt-3">
            {!cameraOn ? (
              <Button size="sm" variant="outline" onClick={startCamera} disabled={isSaving}>
                <Camera className="w-4 h-4" />
                <span className="ml-1.5">Use webcam</span>
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={captureFromCamera} disabled={isSaving || !previewReady}>
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                <span className="ml-1.5">{previewReady ? "Capture photo" : "Starting camera..."}</span>
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()} disabled={isSaving}>
              <Upload className="w-4 h-4" />
              <span className="ml-1.5">Upload file</span>
            </Button>
            {cameraOn && (
              <Button size="sm" variant="ghost" onClick={stopCamera}>
                Cancel camera
              </Button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onFile} />
        </div>
      </div>
      {cameraOn && (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="mt-4 w-full max-w-xs rounded-xl border border-border bg-black"
        />
      )}
    </div>
  );
};

export default IdentityPhotoCard;
