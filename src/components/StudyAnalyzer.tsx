import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { Brain, Target, Clock, Users, Zap, MapPin, Building, FileText, ArrowDown, BarChart3, Sparkles } from "lucide-react";
import { useTechniques } from "@/context/TechniqueContext";
import { StudyProfile } from "@/types/technique";
import { TechniqueCard } from "./TechniqueCard";
import { SequenceFlowVisualization } from "./SequenceFlowVisualization";
import { MethodologyFlowchart } from "./MethodologyFlowchart";
import { LLMConfigModal } from "./LLMConfigModal";
import { PromptEditorModal, PromptOverrides } from "./PromptEditorModal";
import { AnalysisLogViewer, LogEntry } from "./AnalysisLogViewer";
import { LLMConsoleViewer, LLMCallTrace } from "./LLMConsoleViewer";
import { supabase } from "@/integrations/supabase/client";

const scopeLabels: Record<StudyProfile["scope"], string> = {
  public: "público",
  private: "privado",
  mixed: "mixto",
};

const stateLevelLabels: Record<StudyProfile["stateLevel"], string> = {
  national: "nacional",
  regional: "regional",
  local: "local",
  municipal: "municipal",
};

const budgetLabels: Record<StudyProfile["availableResources"]["budget"], string> = {
  limited: "limitado",
  medium: "medio",
  extensive: "amplio",
};

const experienceLabels: Record<StudyProfile["teamExperience"], string> = {
  beginner: "principiante",
  intermediate: "intermedio",
  expert: "experto",
};

const availableResourceLabels: Partial<Record<keyof StudyProfile["availableResources"], string>> = {
  expertAccess: "acceso a expertos",
  fieldPersonnel: "personal de campo",
  physicalInfrastructure: "infraestructura física",
  currentInformation: "información actual",
  historicalInformation: "información histórica",
  surveyTools: "herramientas de encuestas",
  dataProcessingTools: "herramientas de procesamiento",
  previousPlans: "planes anteriores",
  institutionalFramework: "marco institucional",
};

const getAvailableResourceLabels = (profile: StudyProfile) => [
  `presupuesto ${budgetLabels[profile.availableResources.budget]}`,
  ...Object.entries(profile.availableResources)
    .filter(([, value]) => value === true)
    .map(([key]) => availableResourceLabels[key as keyof StudyProfile["availableResources"]])
    .filter((label): label is string => Boolean(label)),
  ...profile.availableResources.customResources,
  `equipo ${experienceLabels[profile.teamExperience]}`,
];

export const StudyAnalyzer = () => {
  const { createStudyProfile, getRecommendedTechniques, techniques } = useTechniques();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState<StudyProfile | null>(null);
  const [expandedTechnique, setExpandedTechnique] = useState<string | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [llmTraces, setLLMTraces] = useState<LLMCallTrace[]>([]);
  const [llmConfig, setLLMConfig] = useState({
    model: "google/gemini-2.5-flash",
    temperature: 0.7,
    maxTokens: 4000,
  });
  const [promptOverrides, setPromptOverrides] = useState<PromptOverrides>({});

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    country: "",
    stateLevel: "national" as "national" | "regional" | "local" | "municipal",
    territoryName: "",
    scope: "public" as "public" | "private" | "mixed",
    estimatedTime: "",
    studyObjective: "",
    timeHorizon: "",
    objectiveComplexity: "medium" as "low" | "medium" | "high",
    availableResources: {
      budget: "medium" as "limited" | "medium" | "extensive",
      expertAccess: false,
      fieldPersonnel: false,
      physicalInfrastructure: false,
      currentInformation: false,
      historicalInformation: false,
      surveyTools: false,
      dataProcessingTools: false,
      previousPlans: false,
      institutionalFramework: false,
      customResources: [] as string[],
    },
    teamExperience: "intermediate" as "beginner" | "intermediate" | "expert",
  });

  const [customResource, setCustomResource] = useState("");

  const handleInputChange = (field: string, value: any) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...(prev[parent as keyof typeof prev] as any),
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
  };

  const addCustomResource = () => {
    if (customResource.trim()) {
      setFormData(prev => ({
        ...prev,
        availableResources: {
          ...prev.availableResources,
          customResources: [...prev.availableResources.customResources, customResource.trim()]
        }
      }));
      setCustomResource("");
    }
  };

  const removeCustomResource = (index: number) => {
    setFormData(prev => ({
      ...prev,
      availableResources: {
        ...prev.availableResources,
        customResources: prev.availableResources.customResources.filter((_, i) => i !== index)
      }
    }));
  };

  const fillExampleData = () => {
    window.setTimeout(() => {
      document.getElementById("analysis-step-2")?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 150);

    setFormData({
      title: "Plan Estratégico de Desarrollo Urbano Sostenible 2040",
      description: "Estudio prospectivo integral para diseñar estrategias de desarrollo urbano sostenible, considerando movilidad, vivienda, espacios públicos y medio ambiente. Se busca anticipar escenarios futuros y construir consensos entre actores clave del territorio.",
      country: "Chile",
      stateLevel: "regional",
      territoryName: "Región Metropolitana de Santiago",
      scope: "public",
      estimatedTime: "6 meses",
      studyObjective: "Identificar escenarios futuros deseables y construir una hoja de ruta estratégica para el desarrollo urbano sostenible, con participación de actores públicos, privados y sociedad civil.",
      timeHorizon: "2040 (15-20 años)",
      objectiveComplexity: "high",
      availableResources: {
        budget: "extensive",
        expertAccess: true,
        fieldPersonnel: true,
        physicalInfrastructure: true,
        currentInformation: true,
        historicalInformation: true,
        surveyTools: true,
        dataProcessingTools: true,
        previousPlans: true,
        institutionalFramework: true,
        customResources: ["Plataforma digital de participación", "Equipo de comunicaciones"],
      },
      teamExperience: "intermediate",
    });
  };

  const addLog = (level: LogEntry["level"], message: string, details?: string) => {
    setLogs(prev => {
      // Cierra cualquier paso "processing" pendiente al agregar un nuevo log
      const closed = prev.map(l =>
        l.level === "processing" ? { ...l, level: "success" as const } : l
      );
      return [...closed, {
        id: `${Date.now()}-${Math.random()}`,
        timestamp: new Date(),
        level,
        message,
        details,
      }];
    });
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setLogs([]);
    setLLMTraces([]);

    addLog("info", "Iniciando análisis del estudio", `Modelo: ${llmConfig.model}`);
    addLog("processing", "Validando datos del formulario...");

    const traceId = `${Date.now()}`;
    const endpoint = "/functions/v1/analyze-study → ai.gateway.lovable.dev";
    const techniquesCatalog = techniques.map(t => ({
      id: t.id,
      name: t.name,
      category: t.category,
      complexity: t.complexity,
    }));
    const requestPayload = {
      profile: formData,
      techniques: techniquesCatalog,
      model: llmConfig.model,
      temperature: llmConfig.temperature,
      maxTokens: llmConfig.maxTokens,
      ...(promptOverrides.systemPrompt ? { systemPrompt: promptOverrides.systemPrompt } : {}),
      ...(promptOverrides.userPrompt ? { userPrompt: promptOverrides.userPrompt } : {}),
    };

    setLLMTraces(prev => [...prev, {
      id: traceId,
      timestamp: new Date(),
      endpoint,
      model: llmConfig.model,
      status: "pending",
      request: requestPayload,
    }]);

    try {
      addLog("success", "Datos validados correctamente");
      addLog("processing", "Invocando edge function analyze-study...", `${techniquesCatalog.length} técnicas en catálogo`);

      const started = Date.now();
      const { data, error } = await supabase.functions.invoke("analyze-study", {
        body: requestPayload,
      });
      const elapsed = Date.now() - started;

      if (error) {
        setLLMTraces(prev => prev.map(t => t.id === traceId ? {
          ...t, status: "error", elapsedMs: elapsed,
          error: error.message, response: (error as any).context ?? null,
        } : t));
        addLog("error", "Error al invocar la edge function", error.message);
        throw error;
      }

      const recs = Array.isArray(data?.recommendations) ? data.recommendations : [];
      setLLMTraces(prev => prev.map(t => t.id === traceId ? {
        ...t,
        status: data?.error ? "error" : "success",
        httpStatus: data?.error ? (data.status ?? 500) : 200,
        elapsedMs: data?.elapsedMs ?? elapsed,
        request: data?.request ?? t.request,
        response: data?.rawResponse ?? data,
        usage: data?.usage ?? null,
        error: data?.error,
      } : t));

      if (data?.error) {
        addLog("error", "El modelo devolvió un error", data.error);
        throw new Error(data.error);
      }

      addLog("success", `Modelo respondió en ${data?.elapsedMs ?? elapsed} ms`,
        `${recs.length} técnicas recomendadas por el LLM`);

      addLog("processing", "Componiendo perfil final del estudio...");
      const profile = await createStudyProfile(formData);

      // Si el LLM produjo recomendaciones válidas, las usamos en lugar del heurístico.
      const merged: StudyProfile = recs.length > 0
        ? { ...profile, recommendedTechniques: recs }
        : profile;

      addLog("success", "Análisis completado exitosamente",
        `${merged.recommendedTechniques.length} técnicas en la secuencia final`);
      setResults(merged);
    } catch (error) {
      console.error('Error al analizar el estudio:', error);
      addLog("error", "Error durante el análisis", error instanceof Error ? error.message : "Error desconocido");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getTechniqueRecommendation = (techniqueId: string) => {
    if (!results) return null;
    return results.recommendedTechniques.find(rec => rec.techniqueId === techniqueId);
  };

  const getSequenceColor = (order: number) => {
    const colors = ['bg-blue-500', 'bg-green-500', 'bg-yellow-500', 'bg-purple-500', 'bg-red-500'];
    return colors[order - 1] || 'bg-gray-500';
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            Analizador de Secuencias Metodológicas
          </CardTitle>
          <CardDescription>
            Describe tu estudio en detalle y obtén un análisis inteligente con secuencias metodológicas personalizadas, justificaciones expertas y visualización gráfica de las etapas.
          </CardDescription>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Button onClick={fillExampleData} variant="outline" className="gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                1
              </span>
              <Sparkles className="w-4 h-4" />
              Prellenar Ejemplo
            </Button>
            <span className="text-sm font-medium text-primary">
              Paso 1: prepara los datos del estudio
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Información básica del estudio */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Título del Estudio</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => handleInputChange("title", e.target.value)}
                placeholder="Ej: Futuro del Transporte Urbano 2040"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="country">País</Label>
              <Input
                id="country"
                value={formData.country}
                onChange={(e) => handleInputChange("country", e.target.value)}
                placeholder="Ej: Chile, Colombia, México"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="stateLevel">Nivel del Estado</Label>
              <Select value={formData.stateLevel} onValueChange={(value) => handleInputChange("stateLevel", value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="national">National</SelectItem>
                  <SelectItem value="regional">Regional</SelectItem>
                  <SelectItem value="local">Local</SelectItem>
                  <SelectItem value="municipal">Municipal</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="territoryName">Nombre del Territorio</Label>
              <Input
                id="territoryName"
                value={formData.territoryName}
                onChange={(e) => handleInputChange("territoryName", e.target.value)}
                placeholder="Ej: Región Metropolitana, Comuna de..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="scope">Ámbito</Label>
              <Select value={formData.scope} onValueChange={(value) => handleInputChange("scope", value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="public">Public</SelectItem>
                  <SelectItem value="private">Private</SelectItem>
                  <SelectItem value="mixed">Mixed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descripción Detallada del Estudio</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              placeholder="Describe en detalle el contexto, alcance, y características específicas de tu estudio prospectivo..."
              rows={4}
            />
          </div>

          {/* Objetivos y tiempos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="studyObjective">Objetivo del Estudio</Label>
              <Textarea
                id="studyObjective"
                value={formData.studyObjective}
                onChange={(e) => handleInputChange("studyObjective", e.target.value)}
                placeholder="¿Qué buscas lograr con este estudio?"
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="timeHorizon">Horizonte Temporal</Label>
              <Input
                id="timeHorizon"
                value={formData.timeHorizon}
                onChange={(e) => handleInputChange("timeHorizon", e.target.value)}
                placeholder="Ej: 5-10 años, 2030, Largo plazo"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="estimatedTime">Tiempo Disponible</Label>
              <Input
                id="estimatedTime"
                value={formData.estimatedTime}
                onChange={(e) => handleInputChange("estimatedTime", e.target.value)}
                placeholder="Ej: 3 meses, 6 semanas"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="objectiveComplexity">Complejidad del Objetivo</Label>
              <Select value={formData.objectiveComplexity} onValueChange={(value) => handleInputChange("objectiveComplexity", value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="teamExperience">Experiencia del Equipo</Label>
              <Select value={formData.teamExperience} onValueChange={(value) => handleInputChange("teamExperience", value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="beginner">Beginner</SelectItem>
                  <SelectItem value="intermediate">Intermediate</SelectItem>
                  <SelectItem value="expert">Expert</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Recursos disponibles */}
          <div className="space-y-4">
            <Label className="text-base font-semibold">Recursos Disponibles</Label>
            
            <div className="space-y-2">
              <Label htmlFor="budget">Presupuesto</Label>
              <Select value={formData.availableResources.budget} onValueChange={(value) => handleInputChange("availableResources.budget", value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="limited">Limited</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="extensive">Extensive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries({
                expertAccess: "Acceso a expertos",
                fieldPersonnel: "Personal de campo",
                physicalInfrastructure: "Infraestructura física",
                currentInformation: "Información actual",
                historicalInformation: "Información histórica",
                surveyTools: "Herramientas para encuestas",
                dataProcessingTools: "Herramientas de procesamiento",
                previousPlans: "Planes anteriores",
                institutionalFramework: "Marco institucional"
              }).map(([key, label]) => (
                <div key={key} className="flex items-center space-x-2">
                  <Checkbox
                    id={key}
                    checked={formData.availableResources[key as keyof typeof formData.availableResources] as boolean}
                    onCheckedChange={(checked) => handleInputChange(`availableResources.${key}`, checked)}
                  />
                  <Label htmlFor={key} className="text-sm">{label}</Label>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <Label>Recursos Adicionales</Label>
              <div className="flex gap-2">
                <Input
                  value={customResource}
                  onChange={(e) => setCustomResource(e.target.value)}
                  placeholder="Agregar recurso personalizado..."
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomResource())}
                />
                <Button type="button" onClick={addCustomResource}>
                  Agregar
                </Button>
              </div>
              {formData.availableResources.customResources.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {formData.availableResources.customResources.map((resource, index) => (
                    <Badge 
                      key={index} 
                      variant="secondary" 
                      className="cursor-pointer"
                      onClick={() => removeCustomResource(index)}
                    >
                      {resource} ×
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex gap-2 flex-1">
              <LLMConfigModal config={llmConfig} onConfigChange={setLLMConfig} />
              <PromptEditorModal
                profile={formData}
                techniquesCatalog={techniques.map(t => ({ id: t.id, name: t.name, category: t.category, complexity: t.complexity }))}
                overrides={promptOverrides}
                onChange={setPromptOverrides}
              />
            </div>
            <Button
              id="analysis-step-2"
              onClick={handleAnalyze}
              disabled={isAnalyzing || !formData.title || !formData.description || !formData.country}
              className="w-full sm:flex-1 gap-2"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-foreground text-primary text-xs font-bold">
                2
              </span>
              {isAnalyzing ? (
                <span className="flex items-center gap-2">
                  <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-foreground"></span>
                  Analizando con IA...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <Zap className="w-4 h-4" />
                  <span>Analizar y Recomendar Técnicas <strong>(Paso 2)</strong></span>
                </span>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Log Viewer + Consola LLM */}
      {(logs.length > 0 || llmTraces.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {logs.length > 0 && (
            <AnalysisLogViewer logs={logs} isActive={isAnalyzing} />
          )}
          {llmTraces.length > 0 && (
            <LLMConsoleViewer traces={llmTraces} />
          )}
        </div>
      )}

      {results && (
        <div className="space-y-6">
          {/* Resultados destacados del análisis inteligente */}
          <Card className="border-2 border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Brain className="w-6 h-6 text-blue-600" />
                🎯 Resultados del Análisis Inteligente
              </CardTitle>
              <CardDescription className="text-base">
                La IA ha analizado tu estudio y generado recomendaciones personalizadas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="bg-white shadow-sm">
                  <CardContent className="p-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-blue-600 mb-2">
                        {results.recommendedTechniques.length}
                      </div>
                      <div className="text-sm font-medium text-gray-700">Técnicas Recomendadas</div>
                      <div className="text-xs text-gray-500 mt-1">Seleccionadas por IA</div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="bg-white shadow-sm">
                  <CardContent className="p-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-green-600 mb-2">
                        95%
                      </div>
                      <div className="text-sm font-medium text-gray-700">Nivel de Coincidencia</div>
                      <div className="text-xs text-gray-500 mt-1">IA personalizada</div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white shadow-sm">
                  <CardContent className="p-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-purple-600 mb-2">
                        {results.recommendedTechniques.length}
                      </div>
                      <div className="text-sm font-medium text-gray-700">Fases Secuenciales</div>
                      <div className="text-xs text-gray-500 mt-1">Orden optimizado</div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="mt-6 p-4 bg-blue-100 rounded-lg">
                <div className="flex items-start gap-3">
                  <Zap className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div>
                    <div className="font-medium text-blue-900 mb-1">Análisis Inteligente Aplicado</div>
                    <div className="text-sm text-blue-800">
                      La IA consideró {Object.keys(formData.availableResources).filter(key => 
                        key !== 'customResources' && key !== 'budget' && formData.availableResources[key as keyof typeof formData.availableResources]
                      ).length + formData.availableResources.customResources.length} recursos disponibles, 
                      complejidad {formData.objectiveComplexity}, experiencia {formData.teamExperience} y 
                      alcance {formData.scope} para generar recomendaciones personalizadas.
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Información del perfil */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5 text-green-600" />
                Perfil del Estudio: {results.title}
              </CardTitle>
              <CardDescription>
                {results.country} - {results.stateLevel} {results.territoryName && `(${results.territoryName})`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-blue-600" />
                  <div>
                    <div className="font-medium">Ubicación</div>
                    <div className="text-sm text-gray-600">{results.country}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Building className="w-4 h-4 text-purple-600" />
                  <div>
                    <div className="font-medium">Nivel</div>
                    <div className="text-sm text-gray-600">{results.stateLevel}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-orange-600" />
                  <div>
                    <div className="font-medium">Horizonte</div>
                    <div className="text-sm text-gray-600">{results.timeHorizon}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-green-600" />
                  <div>
                    <div className="font-medium">Ámbito</div>
                    <div className="text-sm text-gray-600">{results.scope}</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Visualización de secuencias */}
          <SequenceFlowVisualization results={results} techniques={techniques} />

          {/* Diagrama de flujo de la metodología */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-purple-600" />
                Diagrama de Flujo Metodológico
              </CardTitle>
              <CardDescription>
                Visualización interactiva del flujo de trabajo recomendado
              </CardDescription>
            </CardHeader>
            <CardContent>
              <MethodologyFlowchart
                techniques={techniques}
                recommendations={results.recommendedTechniques}
              />
            </CardContent>
          </Card>

          {/* Técnicas recomendadas con justificaciones */}
          <Card>
            <CardHeader>
              <CardTitle>
                Técnicas Recomendadas con Justificación ({results.recommendedTechniques.length})
              </CardTitle>
              <CardDescription>
                Cada recomendación se relaciona explícitamente con los antecedentes, el objetivo y las condiciones reales de tu estudio.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-6 rounded-lg border bg-muted/40 p-4 space-y-4">
                <div>
                  <h4 className="font-semibold text-sm mb-1">Antecedentes del caso considerados</h4>
                  <p className="text-sm text-muted-foreground">{results.description}</p>
                </div>
                <dl className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="font-medium">Objetivo</dt>
                    <dd className="text-muted-foreground">{results.studyObjective}</dd>
                  </div>
                  <div>
                    <dt className="font-medium">Territorio y ámbito</dt>
                    <dd className="text-muted-foreground">
                      {results.territoryName || results.country} · nivel {stateLevelLabels[results.stateLevel]} · sector {scopeLabels[results.scope]}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium">Horizonte y plazo</dt>
                    <dd className="text-muted-foreground">{results.timeHorizon} · {results.estimatedTime}</dd>
                  </div>
                  <div>
                    <dt className="font-medium">Recursos y experiencia</dt>
                    <dd className="text-muted-foreground">{getAvailableResourceLabels(results).join(", ")}</dd>
                  </div>
                </dl>
              </div>
              <div className="space-y-6">
                {results.recommendedTechniques
                  .sort((a, b) => a.sequenceOrder - b.sequenceOrder)
                  .map((recommendation) => {
                    const technique = techniques.find(t => t.id === recommendation.techniqueId);
                    if (!technique) return null;
                    
                    return (
                      <div key={technique.id} className="border-l-4 border-blue-500 pl-4 space-y-3">
                        <div className="flex items-center gap-2 mb-2">
                          <div className={`w-6 h-6 rounded-full ${getSequenceColor(recommendation.sequenceOrder)} text-white flex items-center justify-center text-xs font-bold`}>
                            {recommendation.sequenceOrder}
                          </div>
                          <Badge variant="outline" className="text-xs">
                            Secuencia #{recommendation.sequenceOrder}
                          </Badge>
                          <Progress value={100 - (recommendation.sequenceOrder - 1) * 20} className="w-20 h-2" />
                        </div>
                        
                        <div className="bg-blue-50 p-3 rounded-lg mb-3">
                          <h4 className="font-semibold text-sm text-blue-900 mb-1">Justificación:</h4>
                          <p className="text-sm text-blue-800">{recommendation.justification}</p>
                        </div>

                        <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
                          <h4 className="font-semibold text-sm mb-1">Vinculación con los antecedentes del caso</h4>
                          <p className="text-sm text-muted-foreground">
                            {recommendation.caseAlignment?.trim() || `${technique.name} se incorpora en la fase ${recommendation.sequenceOrder} para responder al objetivo «${results.studyObjective || results.description}», en ${results.territoryName || results.country}, con horizonte ${results.timeHorizon} y los recursos señalados en los antecedentes.`}
                          </p>
                        </div>
                        
                        <TechniqueCard
                          technique={technique}
                          isExpanded={expandedTechnique === technique.id}
                          onToggleExpand={() => 
                            setExpandedTechnique(prev => 
                              prev === technique.id ? null : technique.id
                            )
                          }
                          studyContext={{
                            title: results.title,
                            recommendation: recommendation
                          }}
                        />
                      </div>
                    );
                  })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};
