import { useCallback, useEffect, useRef, useState } from "react";
import { getDoctorAvailability, updateDoctorAvailability } from "@/services/doctor.service";

export const doctorAvailabilityLabels = {
  checking: "Checking live availability",
  online: "Accepting live calls",
  paused: "Live calls paused",
  unavailable: "Could not verify live availability",
};

export function useDoctorAvailability() {
  const [availability, setAvailability] = useState<keyof typeof doctorAvailabilityLabels>("checking");
  const [saving, setSaving] = useState(false);
  const requestVersion = useRef(0);
  const savingRef = useRef(false);

  const refreshAvailability = useCallback(async () => {
    if (savingRef.current) return;
    const version = ++requestVersion.current;
    try {
      const result = await getDoctorAvailability();
      if (version !== requestVersion.current) return;
      const value = result?.isAvailable ?? result?.data?.isAvailable;
      setAvailability(typeof value === "boolean" ? (value ? "online" : "paused") : "unavailable");
    } catch {
      if (version === requestVersion.current) setAvailability("unavailable");
    }
  }, []);

  useEffect(() => {
    void refreshAvailability();
    const timer = window.setInterval(refreshAvailability, 30_000);
    window.addEventListener("focus", refreshAvailability);
    return () => {
      requestVersion.current++;
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshAvailability);
    };
  }, [refreshAvailability]);

  const saveAvailability = async (checked: boolean) => {
    if (savingRef.current) return;
    savingRef.current = true;
    const version = ++requestVersion.current;
    setSaving(true);
    try {
      const result = await updateDoctorAvailability(checked);
      if (result?.success === false || result?.status === "fail" || result?.status === "error") {
        throw new Error("Availability update failed");
      }
      const confirmed = result?.isAvailable ?? result?.data?.isAvailable;
      const value = typeof confirmed === "boolean" ? confirmed : checked;
      if (version === requestVersion.current) setAvailability(value ? "online" : "paused");
    } catch (error) {
      if (version === requestVersion.current) setAvailability("unavailable");
      throw error;
    } finally {
      savingRef.current = false;
      if (version === requestVersion.current) setSaving(false);
    }
  };

  return { availability, refreshAvailability, saveAvailability, saving };
}
