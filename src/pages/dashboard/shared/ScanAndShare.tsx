import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { Printer, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { closeCounterEntry, getCounterQr, getCounterQueue, listCounters, registerCounter, type RegisteredCounter } from "@/services/abdm-counter.service";
import { listDevices } from "@/services/device.service";

interface Kiosk {
  _id: string;
  deviceCode: string;
  name?: string;
}

const counterListKey = ["scan-share-counters"];
const lastCounterKey = "onyx.scanShare.activeCounter";
const counterKey = (counter: RegisteredCounter) => `${counter.productId}:${counter.counterId}`;

function countdown(expiresAt: string, now: number) {
  const expires = Date.parse(expiresAt);
  if (!Number.isFinite(expires)) return "Unavailable";
  const seconds = Math.ceil((expires - now) / 1000);
  if (seconds <= 0) return "Expired";
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function ScanAndShare() {
  const role = (localStorage.getItem("userRole") || "").toLowerCase().replace(/_/g, "-");
  const isAdmin = role === "super-admin" || role === "executive-admin";
  const queryClient = useQueryClient();
  const [productId, setProductId] = useState("");
  const [manualDevice, setManualDevice] = useState(false);
  const [deviceCode, setDeviceCode] = useState("");
  const [counterId, setCounterId] = useState("");
  const [label, setLabel] = useState("OPD Desk 1");
  const [formError, setFormError] = useState("");
  const [selectedCounter, setSelectedCounter] = useState(() => sessionStorage.getItem(lastCounterKey) || "");
  const [now, setNow] = useState(Date.now);

  const devices = useQuery({
    queryKey: ["scan-share-kiosks"],
    queryFn: async () => (await listDevices({ silent: true }) as Kiosk[])
      .filter((kiosk) => /^[a-f0-9]{24}$/i.test(kiosk._id) && !!kiosk.deviceCode),
    retry: false,
  });
  const selectedDevice = devices.data?.find((device) => device._id === productId);
  const counters = useQuery({
    queryKey: counterListKey,
    queryFn: ({ signal }) => listCounters(signal),
    retry: false,
  });
  const registeredCounters = counters.data?.counters || [];
  const activeCounter = registeredCounters.find((counter) => counterKey(counter) === selectedCounter)
    || (registeredCounters.length === 1 ? registeredCounters[0] : undefined);
  const activeKey = activeCounter ? counterKey(activeCounter) : "";
  const activeId = activeCounter?.counterId || "";
  const queueKey = ["scan-share-queue", activeCounter?.productId, activeId];
  const qr = useQuery({
    queryKey: ["scan-share-qr", activeCounter?.productId, activeId],
    queryFn: ({ signal }) => getCounterQr(activeId, signal),
    enabled: !!activeId,
    retry: false,
  });
  const queue = useQuery({
    queryKey: queueKey,
    queryFn: ({ signal }) => getCounterQueue(activeId, signal),
    enabled: !!activeId,
    refetchInterval: 4000,
    refetchIntervalInBackground: false,
    retry: false,
  });

  useEffect(() => {
    if (!activeId) return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [activeId]);

  useEffect(() => {
    if (activeKey) sessionStorage.setItem(lastCounterKey, activeKey);
  }, [activeKey]);

  const registration = useMutation({
    mutationFn: registerCounter,
    onSuccess: async (result, request) => {
      if (result.productId.toLowerCase() !== request.productId.toLowerCase()) {
        setFormError("That counter belongs to another kiosk. Choose a different counter ID.");
        return;
      }
      const counter = { ...result, label: request.label };
      const key = counterKey(counter);
      await queryClient.cancelQueries({ queryKey: counterListKey });
      queryClient.setQueryData<{ counters: RegisteredCounter[] }>(counterListKey, (previous) => {
        const existing = previous?.counters || [];
        return { counters: existing.some((item) => counterKey(item) === key) ? existing : [...existing, counter] };
      });
      setSelectedCounter(key);
      setNow(Date.now());
      void queryClient.invalidateQueries({ queryKey: counterListKey });
      void queryClient.invalidateQueries({ queryKey: ["scan-share-queue", result.productId, result.counterId] });
    },
  });
  const closing = useMutation({
    mutationFn: ({ id, token }: { id: string; token: string }) => closeCounterEntry(id, token),
    onSuccess: async (result) => {
      if (result.status !== "closed") return;
      await queryClient.cancelQueries({ queryKey: queueKey });
      queryClient.setQueryData<typeof queue.data>(queueKey, (previous) => previous && {
        ...previous,
        entries: previous.entries.filter((entry) => entry.tokenNumber !== result.tokenNumber),
      });
      await queryClient.invalidateQueries({ queryKey: queueKey });
    },
  });

  const openCounter = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    const id = counterId.trim();
    const prefix = manualDevice ? deviceCode.trim() : selectedDevice?.deviceCode;
    if (!/^[a-f0-9]{24}$/i.test(productId)) {
      setFormError("Choose a kiosk or enter its 24-character Product ID.");
      return;
    }
    if (!/^[a-z0-9]{1,20}$/i.test(id)) {
      setFormError("Counter ID must contain 1–20 letters or numbers.");
      return;
    }
    if (!isAdmin && (!prefix || !id.startsWith(prefix))) {
      setFormError("Counter ID must start with the kiosk’s device code.");
      return;
    }
    if (!label.trim()) {
      setFormError("Enter a counter label.");
      return;
    }
    registration.mutate({ counterId: id, productId, label: label.trim() });
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Scan &amp; Share</h1>
        <p className="text-sm text-muted-foreground">Set up a kiosk counter and serve patients from its live queue.</p>
      </header>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
          <CardTitle className="text-base">Registered counters</CardTitle>
          <Button variant="ghost" size="icon" aria-label="Refresh registered counters"
            disabled={counters.isFetching || registration.isPending || closing.isPending}
            onClick={() => void counters.refetch()}>
            <RefreshCw className="size-4" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {counters.isPending && <p role="status" className="text-sm">Loading registered counters…</p>}
          {counters.error && <p role="alert" className="text-sm text-destructive">{counters.error.message}</p>}
          {counters.isSuccess && registeredCounters.length === 0 && <p className="text-sm text-muted-foreground">No counters have been registered for your kiosks.</p>}
          {!!registeredCounters.length && (
            <div className="max-w-md space-y-1.5">
              <Label htmlFor="scan-share-registered-counter">Open a registered counter</Label>
              <select id="scan-share-registered-counter" value={activeKey}
                disabled={registration.isPending || closing.isPending}
                className="h-10 w-full rounded-md border bg-background px-2 text-sm"
                onChange={(event) => {
                  setSelectedCounter(event.target.value);
                  setNow(Date.now());
                  closing.reset();
                }}>
                <option value="" disabled>Choose a counter</option>
                {registeredCounters.map((counter) => (
                  <option key={counterKey(counter)} value={counterKey(counter)}>
                    {counter.label ? `${counter.label} · ${counter.counterId}` : counter.counterId}
                  </option>
                ))}
              </select>
            </div>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base">OPD counter setup</CardTitle></CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={openCounter}>
            <fieldset disabled={registration.isPending || closing.isPending} className="space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                <div className="space-y-1">
                  <Label htmlFor="scan-share-kiosk">{manualDevice ? "Kiosk Product ID" : "Kiosk"}</Label>
                  {manualDevice ? (
                    <Input id="scan-share-kiosk" value={productId} maxLength={24} onChange={(event) => setProductId(event.target.value.trim())} />
                  ) : (
                    <select id="scan-share-kiosk" value={productId} className="h-10 w-full rounded-md border bg-background px-2 text-sm"
                      onChange={(event) => {
                        const device = devices.data?.find((item) => item._id === event.target.value);
                        setProductId(event.target.value);
                        setCounterId(device ? `${device.deviceCode}OPD1` : "");
                      }}>
                      <option value="">{devices.isPending ? "Loading kiosks…" : "Choose a kiosk"}</option>
                      {devices.data?.map((device) => (
                        <option key={device._id} value={device._id}>{device.name ? `${device.name} · ${device.deviceCode}` : device.deviceCode}</option>
                      ))}
                    </select>
                  )}
                </div>
                {manualDevice && !isAdmin && (
                  <div className="space-y-1">
                    <Label htmlFor="scan-share-device-code">Device code</Label>
                    <Input id="scan-share-device-code" value={deviceCode} onChange={(event) => setDeviceCode(event.target.value)} />
                  </div>
                )}
                <div className="space-y-1">
                  <Label htmlFor="scan-share-counter">Counter ID</Label>
                  <Input id="scan-share-counter" value={counterId} maxLength={20} onChange={(event) => setCounterId(event.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="scan-share-label">Counter label</Label>
                  <Input id="scan-share-label" value={label} onChange={(event) => setLabel(event.target.value)} />
                </div>
              </div>
              {devices.isError && <p className="text-sm text-muted-foreground">Kiosks could not be loaded. Enter your assigned kiosk manually.</p>}
              <div className="flex flex-wrap gap-2">
                <Button type="submit">{registration.isPending ? "Opening counter…" : "Open counter"}</Button>
                <Button type="button" variant="outline" onClick={() => {
                  setManualDevice(!manualDevice);
                  setProductId("");
                  setCounterId("");
                  setFormError("");
                  registration.reset();
                }}>{manualDevice ? "Choose from kiosk list" : "Enter kiosk manually"}</Button>
              </div>
            </fieldset>
            {(formError || registration.error) && <p role="alert" className="text-sm text-destructive">{formError || registration.error?.message}</p>}
          </form>
        </CardContent>
      </Card>

      {activeCounter && (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(250px,1fr)_2fr]">
          <Card>
            <CardHeader><CardTitle className="text-base">Counter QR</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {qr.isPending && <p role="status" className="text-sm">Loading QR…</p>}
              {qr.error && <div className="space-y-2"><p role="alert" className="text-sm text-destructive">{qr.error.message}</p><Button variant="outline" onClick={() => void qr.refetch()}>Retry</Button></div>}
              {qr.data && (
                <>
                  <div id="abdm-counter-print" className="space-y-2 rounded-lg bg-white p-3 text-center text-slate-900">
                    <h2 className="text-lg font-semibold">{activeCounter.label}</h2>
                    <p className="text-sm">Scan &amp; Share your ABHA profile</p>
                    <QRCodeSVG value={qr.data.url} size={220} marginSize={4} level="M" className="mx-auto h-auto max-w-full" />
                    <p className="text-sm">{activeId}</p>
                    <p className="text-xs text-slate-600">
                      Sandbox QR codes require the NHA Sandbox PHR APK. Play Store ABHA and Aarogya Setu accept production QR codes from phr.abdm.gov.in.
                    </p>
                  </div>
                  <Button variant="outline" onClick={() => window.print()}><Printer className="mr-2 size-4" />Print QR</Button>
                  <style>{`@media print {
                    body:has(#abdm-counter-print) * { visibility: hidden !important; }
                    body:has(#abdm-counter-print) #abdm-counter-print,
                    body:has(#abdm-counter-print) #abdm-counter-print * { visibility: visible !important; }
                    #abdm-counter-print { position: fixed; inset: 12mm 0 auto; background: white; }
                  }`}</style>
                </>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
              <CardTitle className="text-base">Live queue · {activeId}</CardTitle>
              <Button variant="ghost" size="icon" aria-label="Refresh queue" disabled={queue.isFetching} onClick={() => void queue.refetch()}>
                <RefreshCw className="size-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {queue.isPending && <p role="status" className="text-sm">Loading queue…</p>}
              {queue.error && <p role="alert" className="text-sm text-destructive">{queue.error.message}</p>}
              {closing.error && <p role="alert" className="text-sm text-destructive">{closing.error.message}</p>}
              {queue.data?.entries.length === 0 && <p className="text-sm text-muted-foreground">No patients in the queue. Patients appear here after scanning and sharing their profile.</p>}
              {!!queue.data?.entries.length && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead><tr className="border-b text-muted-foreground">
                      <th scope="col" className="p-2">Token</th>
                      <th scope="col" className="p-2">Patient code</th>
                      <th scope="col" className="p-2">Expires in</th>
                      <th scope="col" className="p-2"><span className="sr-only">Action</span></th>
                    </tr></thead>
                    <tbody>
                      {queue.data.entries.map((entry) => (
                        <tr key={entry.tokenNumber} className="border-b">
                          <td className="p-2 font-semibold">{entry.tokenNumber}</td>
                          <td className="p-2">{entry.patientCode}</td>
                          <td className="p-2 tabular-nums">{countdown(entry.expiresAt, now)}</td>
                          <td className="p-2 text-right">
                            <Button size="sm" variant="outline" aria-label={`Mark token ${entry.tokenNumber} served`}
                              disabled={closing.isPending || Date.parse(entry.expiresAt) <= now}
                              onClick={() => closing.mutate({ id: activeId, token: entry.tokenNumber })}>
                              {closing.isPending && closing.variables?.token === entry.tokenNumber ? "Closing…" : "Served"}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
