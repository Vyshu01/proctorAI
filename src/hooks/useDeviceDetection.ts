import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import * as cocoSsd from "@tensorflow-models/coco-ssd";

const GADGET_LABELS: Record<string, string> = {
  "cell phone": "a phone",
  remote: "a remote control",
  tv: "a television",
};

interface UseDeviceDetectionOptions {
  videoRef: RefObject<HTMLVideoElement>;
  enabled: boolean;
  onViolation: (message: string) => void;
}

export function useDeviceDetection({ videoRef, enabled, onViolation }: UseDeviceDetectionOptions) {
  const onViolationRef = useRef(onViolation);
  onViolationRef.current = onViolation;

  useEffect(() => {
    if (!enabled) return;

    let stopped = false;
    let timer = 0;
    let model: cocoSsd.ObjectDetection | null = null;
    let hits = 0;
    let coolingDown = false;

    const watch = async () => {
      if (stopped) return;
      const video = videoRef.current;
      if (model && video && video.readyState >= 2 && !coolingDown) {
        try {
          const predictions = await model.detect(video);
          const gadget = predictions.find((item) => GADGET_LABELS[item.class] && item.score >= 0.6);
          if (gadget) {
            hits += 1;
            if (hits >= 2) {
              hits = 0;
              coolingDown = true;
              onViolationRef.current(
                `Electronic device detected in the camera: ${GADGET_LABELS[gadget.class]}. Put it away.`,
              );
              window.setTimeout(() => {
                coolingDown = false;
              }, 8000);
            }
          } else {
            hits = 0;
          }
        } catch {
          // A single failed frame should not stop the rest of the exam.
        }
      }
      if (!stopped) timer = window.setTimeout(watch, 1000);
    };

    cocoSsd.load({ base: "lite_mobilenet_v2" })
      .then((loaded) => {
        if (stopped) {
          loaded.dispose();
          return;
        }
        model = loaded;
        watch();
      })
      .catch((error) => {
        console.error("Device detection model failed to load:", error);
      });

    return () => {
      stopped = true;
      window.clearTimeout(timer);
      model?.dispose();
    };
  }, [enabled, videoRef]);
}
