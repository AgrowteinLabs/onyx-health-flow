import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  FlaskConical,
  Plus,
  Search,
  Edit2,
  Trash2,
  Loader2,
  Info,
  RefreshCw,
  Layers,
  Check,
  ChevronsUpDown,
  AlertTriangle,
} from "lucide-react";
import { listModels, updateModelTests, Model } from "@/services/model.service";
import {
  listTests,
  getTest,
  addTest,
  updateTest,
  deleteTest,
  TestSummary,
  TestType,
  TestSection,
  ReportSection,
  TEST_TYPES,
  TEST_SECTIONS,
  REPORT_SECTIONS,
} from "@/services/test.service";

const UNCODED_RAPID_KEYS = [
  "BRT_CHKIGM",
  "BRT_MALAG",
  "BRT_HPLRI",
  "BRT_LPTMG",
  "BRT_FLRS",
  "BRT_HIVTRI",
  "BRT_TYPMG",
  "BRT_MALAB",
  "BRT_CRDANT",
  "URT_OVULH",
];

const EA_TestCatalog = () => {
  const { toast } = useToast();
  const [tests, setTests] = useState<TestSummary[]>([]);
  const [search, setSearch] = useState("");
  const [pendingSignOffOnly, setPendingSignOffOnly] = useState(false);
  const [loading, setLoading] = useState(false);

  // Add / Edit Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Form fields
  const [name, setName] = useState("");
  const [appTestKey, setAppTestKey] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<TestType>("manual-entry");
  const [section, setSection] = useState<TestSection>("basic");
  const [reportSection, setReportSection] = useState<ReportSection>("Vitals");
  const [methodText, setMethodText] = useState("");
  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState<number | null>(null);
  const [propagatePrice, setPropagatePrice] = useState(false);

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState<TestSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Model test assignment state (PATCH /api/model/:id/tests)
  const [modelDialogOpen, setModelDialogOpen] = useState(false);
  const [models, setModels] = useState<Model[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsError, setModelsError] = useState<string | null>(null);
  const [modelSearch, setModelSearch] = useState("");
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<Model | null>(null);
  const [modelActionMode, setModelActionMode] = useState<"add" | "remove">("add");
  const [modelTestSearch, setModelTestSearch] = useState("");
  const [selectedModelTestIds, setSelectedModelTestIds] = useState<string[]>([]);
  const [syncProducts, setSyncProducts] = useState(true);
  const [removeFromProducts, setRemoveFromProducts] = useState(false);
  const [updatingModel, setUpdatingModel] = useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);

  const fetchTests = async () => {
    setLoading(true);
    try {
      const list = await listTests();
      setTests(list);
    } catch (err: any) {
      toast({
        title: "Failed to load test catalog",
        description: err?.response?.data?.error || err?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreateModal = () => {
    setFormMode("create");
    setEditingId(null);
    setName("");
    setAppTestKey("");
    setDescription("");
    setType("manual-entry");
    setSection("basic");
    setReportSection("Vitals");
    setMethodText("");
    setPrice("");
    setOriginalPrice(null);
    setPropagatePrice(false);
    setFormOpen(true);
  };

  const openEditModal = async (item: TestSummary) => {
    setFormMode("edit");
    setEditingId(item.test_id);
    setFormOpen(true);
    setLoadingDetail(true);
    setPropagatePrice(false);
    try {
      const full = await getTest(item.test_id);
      setName(full.name || "");
      setAppTestKey(full.appTestKey || item.appTestKey || "");
      setDescription(full.description || "");
      setType(full.type || "manual-entry");
      setSection(full.section || "basic");
      setReportSection(full.reportSection || "Vitals");
      setMethodText(Array.isArray(full.method) ? full.method.join(", ") : "");
      setPrice(full.price !== undefined ? String(full.price) : "");
      setOriginalPrice(typeof full.price === "number" ? full.price : null);
    } catch (err: any) {
      toast({
        title: "Failed to load test details",
        description: err?.response?.data?.error || err?.message || "Please try again.",
        variant: "destructive",
      });
      setFormOpen(false);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const methods = methodText
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean);
    const parsedPrice = Number(price);

    if (!name.trim() || !description.trim() || methods.length === 0 || Number.isNaN(parsedPrice)) {
      toast({
        title: "Missing required fields",
        description: "Name, description, at least one method, and a valid price are required.",
        variant: "destructive",
      });
      return;
    }

    if (formMode === "create" && !appTestKey.trim()) {
      toast({
        title: "Missing appTestKey",
        description: "appTestKey is required and cannot be changed once created.",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      if (formMode === "create") {
        await addTest({
          name: name.trim(),
          appTestKey: appTestKey.trim(),
          description: description.trim(),
          type,
          section,
          reportSection,
          method: methods,
          price: parsedPrice,
        });
        toast({
          title: "Test added",
          description:
            "Remember to add a corresponding TestFhirMap LOINC/UCUM entry so M2 FHIR bundles do not fall back to generic text Observations.",
        });
      } else if (editingId) {
        const res = await updateTest(editingId, {
          name: name.trim(),
          description: description.trim(),
          type,
          section,
          reportSection,
          method: methods,
          price: parsedPrice,
          ...(originalPrice !== null && parsedPrice !== originalPrice
            ? { propagatePrice }
            : {}),
        });
        toast({
          title: "Test updated",
          description: res.productsUpdated
            ? `Updated test and propagated price to ${res.productsUpdated} product(s).`
            : "Test details updated successfully.",
        });
      }
      setFormOpen(false);
      fetchTests();
    } catch (err: any) {
      toast({
        title: formMode === "create" ? "Failed to add test" : "Failed to update test",
        description: err?.response?.data?.error || err?.message || "Request failed.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteTest(deleteTarget.test_id);
      toast({ title: "Test deleted successfully" });
      setDeleteTarget(null);
      fetchTests();
    } catch (err: any) {
      toast({
        title: "Cannot delete test",
        description:
          err?.response?.data?.error ||
          err?.message ||
          "Test may be in use by sessions, devices, or models.",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  const formatModelLabel = (modelNo?: string, version?: string) => {
    const m = (modelNo || "").trim();
    const v = (version || "").trim();
    if (!v) return m;
    if (m.toLowerCase().endsWith(`-${v.toLowerCase()}`) || m.toLowerCase().includes(v.toLowerCase())) {
      return m;
    }
    return `${m}-${v}`;
  };

  const getAssignedTestIds = (model: Model | null): string[] => {
    if (!model || !Array.isArray(model.tests)) return [];
    return model.tests.map((t) => (typeof t === "string" ? t : t._id)).filter(Boolean);
  };

  const fetchModels = async (query = "") => {
    setModelsLoading(true);
    setModelsError(null);
    try {
      const list = await listModels(query);
      setModels(list);
      if (selectedModel) {
        const updated = list.find((m) => m._id === selectedModel._id);
        if (updated) setSelectedModel(updated);
      }
    } catch (err: any) {
      setModelsError(err?.response?.data?.error || err?.message || "Failed to load models.");
    } finally {
      setModelsLoading(false);
    }
  };

  useEffect(() => {
    if (!modelDialogOpen) return;
    const timer = setTimeout(() => {
      fetchModels(modelSearch);
    }, 250);
    return () => clearTimeout(timer);
  }, [modelDialogOpen, modelSearch]);

  const toggleModelTestId = (testId: string) => {
    setSelectedModelTestIds((prev) =>
      prev.includes(testId) ? prev.filter((id) => id !== testId) : [...prev, testId]
    );
  };

  const executeModelTestsUpdate = async () => {
    if (!selectedModel?._id || selectedModelTestIds.length === 0) return;

    setUpdatingModel(true);
    try {
      const res = await updateModelTests(selectedModel._id, {
        add: modelActionMode === "add" ? selectedModelTestIds : [],
        remove: modelActionMode === "remove" ? selectedModelTestIds : [],
        syncProducts: modelActionMode === "add" ? syncProducts : false,
        removeFromProducts: modelActionMode === "remove" ? removeFromProducts : false,
      });
      toast({
        title: `Updated ${formatModelLabel(res.modelNo, res.version)}`,
        description: `Products updated: ${res.productsUpdated}. Total model tests: ${res.tests?.length ?? 0}.`,
      });
      setSelectedModel((prev) => (prev ? { ...prev, tests: res.tests ?? [] } : prev));
      setSelectedModelTestIds([]);
      setConfirmRemoveOpen(false);
      await fetchModels(modelSearch);
    } catch (err: any) {
      toast({
        title: "Failed to update model tests",
        description: err?.response?.data?.error || err?.message || "Request failed.",
        variant: "destructive",
      });
    } finally {
      setUpdatingModel(false);
    }
  };

  const handleModelTestsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModel?._id || selectedModelTestIds.length === 0) {
      toast({
        title: "Missing model or tests",
        description: "Select a model and at least one test.",
        variant: "destructive",
      });
      return;
    }

    if (modelActionMode === "remove") {
      setConfirmRemoveOpen(true);
      return;
    }

    await executeModelTestsUpdate();
  };

  const q = search.toLowerCase().trim();
  const filtered = tests.filter((test) => {
    if (pendingSignOffOnly && !UNCODED_RAPID_KEYS.includes(test.appTestKey ?? "")) {
      return false;
    }
    return !q ||
      test.name?.toLowerCase().includes(q) ||
      test.appTestKey?.toLowerCase().includes(q) ||
      test.description?.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <FlaskConical className="h-6 w-6 text-primary" />
            Test Catalog
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage diagnostic tests (`TestDetails`). `appTestKey` is immutable after creation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchTests} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={() => setModelDialogOpen(true)}>
            <Layers className="h-4 w-4 mr-1.5" />
            Assign to Model
          </Button>
          <Button size="sm" onClick={openCreateModal}>
            <Plus className="h-4 w-4 mr-1.5" />
            Add Test
          </Button>
        </div>
      </div>

      {/* ABDM M2 FHIR LOINC Notice */}
      <Card className="border-amber-200 bg-amber-50/50">
        <CardContent className="pt-4 pb-4 flex items-start gap-3 text-xs text-amber-900">
          <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">
              ABDM M2 FHIR mapping
            </p>
            <p>
              Whenever a new diagnostic test is added here, add a corresponding{" "}
              <code className="font-mono bg-amber-100 px-1 rounded">TestFhirMap</code> LOINC/UCUM
              entry on the backend so FHIR bundles emit coded Observations instead of generic text.
            </p>
            <p>
              Clinical sign-off is pending for {UNCODED_RAPID_KEYS.length} rapid and urine tests.
              Confirm the analyte, specimen, and method for each kiosk kit before assigning a LOINC code.
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-pressed={pendingSignOffOnly}
              onClick={() => {
                setPendingSignOffOnly((current) => !current);
                setSearch("");
              }}
            >
              {pendingSignOffOnly ? "Show all tests" : "Show tests pending sign-off"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Search & Table */}
      <Card>
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <CardTitle className="text-base">
            Diagnostic Tests ({filtered.length})
          </CardTitle>
          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search name, key, description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Loading test catalog...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">
              No tests found.
            </div>
          ) : (
            <div className="divide-y">
              {filtered.map((item) => (
                <div
                  key={item.test_id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm">{item.name}</span>
                      {item.appTestKey && (
                        <Badge variant="secondary" className="font-mono text-[11px]">
                          {item.appTestKey}
                        </Badge>
                      )}
                      {item.appTestKey && UNCODED_RAPID_KEYS.includes(item.appTestKey) && (
                        <Badge
                          variant="outline"
                          className="text-[10px] border-amber-300 text-amber-700 bg-amber-50"
                        >
                          LOINC Pending Sign-Off
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {item.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(item)}
                    >
                      <Edit2 className="h-3.5 w-3.5 mr-1" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {formMode === "create" ? "Add Diagnostic Test" : "Edit Diagnostic Test"}
            </DialogTitle>
            <DialogDescription>
              {formMode === "create"
                ? "Create a new TestDetails catalog entry."
                : "Update test details. appTestKey is immutable."}
            </DialogDescription>
          </DialogHeader>

          {loadingDetail ? (
            <div className="py-10 flex items-center justify-center gap-2 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Loading test details...</span>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="test-name">Name *</Label>
                  <Input
                    id="test-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Blood Pressure"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="test-key">
                    appTestKey * {formMode === "edit" && "(immutable)"}
                  </Label>
                  <Input
                    id="test-key"
                    value={appTestKey}
                    onChange={(e) => setAppTestKey(e.target.value)}
                    placeholder="e.g. VITAL_BP"
                    disabled={formMode === "edit"}
                    className="font-mono"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="test-desc">Description *</Label>
                <Textarea
                  id="test-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Clinical description of the test"
                  rows={2}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label>Type *</Label>
                  <Select value={type} onValueChange={(v) => setType(v as TestType)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TEST_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Section *</Label>
                  <Select value={section} onValueChange={(v) => setSection(v as TestSection)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TEST_SECTIONS.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Report Section *</Label>
                  <Select
                    value={reportSection}
                    onValueChange={(v) => setReportSection(v as ReportSection)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {REPORT_SECTIONS.map((rs) => (
                        <SelectItem key={rs} value={rs}>
                          {rs}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="test-method">Methods (comma-separated) *</Label>
                  <Input
                    id="test-method"
                    value={methodText}
                    onChange={(e) => setMethodText(e.target.value)}
                    placeholder="e.g. Oscillometric, Manual"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="test-price">Price (INR) *</Label>
                  <Input
                    id="test-price"
                    type="number"
                    min="0"
                    step="any"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="0"
                    required
                  />
                </div>
              </div>

              {formMode === "edit" &&
                originalPrice !== null &&
                price !== "" &&
                Number(price) !== originalPrice && (
                  <div className="flex items-center gap-2 pt-1">
                    <Checkbox
                      id="propagate-price"
                      checked={propagatePrice}
                      onCheckedChange={(checked) => setPropagatePrice(checked === true)}
                    />
                    <Label htmlFor="propagate-price" className="text-xs font-normal cursor-pointer">
                      Propagate new price to products still using the old catalog price ({originalPrice})
                    </Label>
                  </div>
                )}

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFormOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
                  {formMode === "create" ? "Add Test" : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Diagnostic Test</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-semibold text-foreground">{deleteTarget?.name}</span>? This
              will also remove any associated `TestFhirMap` entry. Deletion is blocked if the test
              is referenced by existing sessions, devices, or models.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleting}
            >
              {deleting && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign / Remove Tests on Model Dialog */}
      <Dialog
        open={modelDialogOpen}
        onOpenChange={(open) => {
          setModelDialogOpen(open);
          if (!open) {
            setModelDropdownOpen(false);
            setConfirmRemoveOpen(false);
          }
        }}
      >
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Assign or Remove Model Tests</DialogTitle>
            <DialogDescription>
              Update catalogue tests on a device model. Existing assigned tests and custom product
              prices are always preserved.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleModelTestsSubmit} className="space-y-4">
            {/* Searchable Model Selection Dropdown */}
            <div className="space-y-1.5 relative">
              <Label>Model *</Label>
              <Button
                type="button"
                variant="outline"
                role="combobox"
                aria-expanded={modelDropdownOpen}
                onClick={() => setModelDropdownOpen((prev) => !prev)}
                className="w-full justify-between font-normal"
              >
                {selectedModel ? (
                  <span className="font-medium">
                    {formatModelLabel(selectedModel.modelNo, selectedModel.version)}
                  </span>
                ) : (
                  <span className="text-muted-foreground">Select a device model...</span>
                )}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>

              {modelDropdownOpen && (
                <div className="border rounded-md bg-popover text-popover-foreground shadow-md mt-1 p-2 space-y-2 z-50">
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
                    <Input
                      value={modelSearch}
                      onChange={(e) => setModelSearch(e.target.value)}
                      placeholder="Search model number or version..."
                      className="pl-8 h-8 text-xs"
                      autoFocus
                    />
                  </div>
                  <div className="max-h-44 overflow-y-auto space-y-1">
                    {modelsLoading ? (
                      <div className="flex items-center justify-center py-4 text-xs text-muted-foreground">
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Loading models...
                      </div>
                    ) : modelsError ? (
                      <div className="py-3 px-2 text-xs text-destructive text-center">
                        {modelsError}
                      </div>
                    ) : models.length === 0 ? (
                      <div className="py-3 px-2 text-xs text-muted-foreground text-center">
                        No models found.
                      </div>
                    ) : (
                      models.map((m) => {
                        const label = formatModelLabel(m.modelNo, m.version);
                        const isSelected = selectedModel?._id === m._id;
                        return (
                          <button
                            key={m._id}
                            type="button"
                            onClick={() => {
                              setSelectedModel(m);
                              setModelDropdownOpen(false);
                              setSelectedModelTestIds([]);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded hover:bg-muted/60 text-left ${
                              isSelected ? "bg-muted font-semibold" : ""
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <Check
                                className={`h-3.5 w-3.5 ${
                                  isSelected ? "opacity-100 text-primary" : "opacity-0"
                                }`}
                              />
                              <span>{label}</span>
                            </div>
                            <span className="text-[10px] text-muted-foreground">
                              {Array.isArray(m.tests) ? `${m.tests.length} tests` : "0 tests"}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Action Mode */}
            <div className="space-y-1.5">
              <Label>Action</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={modelActionMode === "add" ? "default" : "outline"}
                  onClick={() => {
                    setModelActionMode("add");
                    setSelectedModelTestIds([]);
                  }}
                >
                  Add Tests
                </Button>
                <Button
                  type="button"
                  variant={modelActionMode === "remove" ? "destructive" : "outline"}
                  onClick={() => {
                    setModelActionMode("remove");
                    setSelectedModelTestIds([]);
                  }}
                >
                  Remove Tests
                </Button>
              </div>
            </div>

            {/* Test Selection */}
            {(() => {
              const assignedIds = getAssignedTestIds(selectedModel);
              const tq = modelTestSearch.toLowerCase().trim();
              const filteredModalTests = tests.filter(
                (t) =>
                  !tq ||
                  t.name?.toLowerCase().includes(tq) ||
                  t.appTestKey?.toLowerCase().includes(tq)
              );
              const selectableTests = filteredModalTests.filter((t) => {
                const isAssigned = assignedIds.includes(t.test_id);
                return modelActionMode === "add" ? !isAssigned : isAssigned;
              });

              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>
                      Select Tests ({selectedModelTestIds.length} selected)
                    </Label>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-xs"
                        disabled={!selectedModel || selectableTests.length === 0}
                        onClick={() =>
                          setSelectedModelTestIds(selectableTests.map((t) => t.test_id))
                        }
                      >
                        Select All
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-xs"
                        disabled={selectedModelTestIds.length === 0}
                        onClick={() => setSelectedModelTestIds([])}
                      >
                        Deselect All
                      </Button>
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
                    <Input
                      value={modelTestSearch}
                      onChange={(e) => setModelTestSearch(e.target.value)}
                      placeholder="Search diagnostic tests by name or key..."
                      className="pl-8 h-8 text-xs"
                    />
                  </div>

                  <div className="max-h-52 overflow-y-auto border rounded-md p-2 space-y-1">
                    {filteredModalTests.length === 0 ? (
                      <div className="py-4 text-center text-xs text-muted-foreground">
                        No diagnostic tests match your search.
                      </div>
                    ) : (
                      filteredModalTests.map((t) => {
                        const isAssigned = assignedIds.includes(t.test_id);
                        const isSelectable =
                          !!selectedModel &&
                          (modelActionMode === "add" ? !isAssigned : isAssigned);
                        const isChecked = selectedModelTestIds.includes(t.test_id);

                        return (
                          <label
                            key={t.test_id}
                            className={`flex items-center gap-2 text-xs py-1.5 px-2 rounded ${
                              isSelectable
                                ? "hover:bg-muted/50 cursor-pointer"
                                : "opacity-55 cursor-not-allowed bg-muted/20"
                            }`}
                          >
                            <Checkbox
                              checked={isChecked}
                              disabled={!isSelectable}
                              onCheckedChange={() => {
                                if (isSelectable) toggleModelTestId(t.test_id);
                              }}
                            />
                            <span className="font-medium truncate">{t.name}</span>
                            {isAssigned && (
                              <Badge
                                variant="secondary"
                                className="text-[10px] px-1.5 py-0 h-4 shrink-0"
                              >
                                Assigned
                              </Badge>
                            )}
                            {t.appTestKey && (
                              <span className="font-mono text-[10px] text-muted-foreground ml-auto shrink-0">
                                {t.appTestKey}
                              </span>
                            )}
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })()}

            {modelActionMode === "add" ? (
              <div className="flex items-center gap-2">
                <Checkbox
                  id="sync-products"
                  checked={syncProducts}
                  onCheckedChange={(c) => setSyncProducts(c === true)}
                />
                <Label htmlFor="sync-products" className="text-xs font-normal cursor-pointer">
                  Sync added tests to existing products of this model & version (`syncProducts`)
                </Label>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Checkbox
                  id="remove-from-products"
                  checked={removeFromProducts}
                  onCheckedChange={(c) => setRemoveFromProducts(c === true)}
                />
                <Label htmlFor="remove-from-products" className="text-xs font-normal cursor-pointer">
                  Also remove selected tests from existing products (`removeFromProducts`)
                </Label>
              </div>
            )}

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModelDialogOpen(false)}
                disabled={updatingModel}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant={modelActionMode === "remove" ? "destructive" : "default"}
                disabled={
                  updatingModel || !selectedModel?._id || selectedModelTestIds.length === 0
                }
              >
                {updatingModel && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
                {modelActionMode === "add" ? "Add to Model" : "Remove from Model"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog before Removing Model Tests */}
      <Dialog open={confirmRemoveOpen} onOpenChange={setConfirmRemoveOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Confirm Test Removal
            </DialogTitle>
            <DialogDescription>
              You are about to remove{" "}
              <span className="font-semibold text-foreground">
                {selectedModelTestIds.length} test(s)
              </span>{" "}
              from{" "}
              <span className="font-semibold text-foreground">
                {selectedModel
                  ? formatModelLabel(selectedModel.modelNo, selectedModel.version)
                  : "this model"}
              </span>
              .
              {removeFromProducts && (
                <span className="block mt-2 text-destructive font-medium">
                  Warning: These tests will also be removed from all existing products of this
                  model and version.
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmRemoveOpen(false)}
              disabled={updatingModel}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={executeModelTestsUpdate}
              disabled={updatingModel}
            >
              {updatingModel && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Confirm Removal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EA_TestCatalog;
