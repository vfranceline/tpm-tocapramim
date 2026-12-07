import os
from pathlib import Path
from dotenv import load_dotenv
load_dotenv(dotenv_path=Path(__file__).with_name(".env"))
import json
import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai

app = FastAPI(title="TPM - Motor Preventivo e Nutricional")

frontend_origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,https://tpm-toca-pra-mim.lovable.app",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+):\d+",
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Carrega o modelo Random Forest treinado
artefato = joblib.load(Path(__file__).with_name("modelo_tpm.joblib"))
modelo = artefato["modelo"]
colunas_treino = artefato["colunas"]
mapa_risco = {0: "Baixo", 1: "Atenção", 2: "Alto"}

# Banco em memória para o protótipo (guarda rascunhos e aprovações)
rascunhos_db = []

class CheckInInput(BaseModel):
    atleta: str = "Camila S."
    horas_sono: float = 6.0
    qualidade_sono: int = 3
    variacao_carga_pct: float = 20.0
    rpe: int = 8
    dor_muscular: int = 4
    estresse: int = 4
    historico_lesao_6m: int = 1
    fase_ciclo: str = "menstrual"
    restricoes_alimentares: str = "Nenhuma"
    
class AprovacaoInput(BaseModel):
    texto_final: str
    nutricionista: str = "Dra. Mariana Costa"

def gerar_rascunho_gemini(checkin: CheckInInput, risco: str) -> str:
    fallback_bonito = f"""**Foco Nutricional do Dia:**
Priorizar recuperação muscular e reposição de glicogênio diante do risco {risco} (sono de {checkin.horas_sono}h e carga em {checkin.variacao_carga_pct}%).

**Pré-treino (Energia e Prontidão):**
- Opção 1: Tapioca com ovos mexidos e 1 banana com aveia.
- Opção 2: Cuscuz com frango desfiado e suco natural de laranja.

**Pós-treino (Recuperação Muscular):**
- Opção 1: Arroz, feijão, peito de frango grelhado, batata-doce e salada verde-escura.
- Opção 2: Vitamina de frutas vermelhas com iogurte natural proteico e aveia.

**Ceia e Suporte ao Sono / Ciclo:**
- Mingau de aveia com banana, canela e sementes de abóbora para suporte ao sono e fase {checkin.fase_ciclo}.

**Hidratação e Micronutrientes-chave:**
- Reforçar ingestão hídrica com eletrólitos e priorizar fontes de ferro + vitamina C nas refeições principais.

**Nota para a Nutricionista:**
- Validar sinais de fadiga acumulada e ajustar porções conforme a carga prevista para os próximos 3 dias."""

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return fallback_bonito

    try:
        client = genai.Client(api_key=api_key)
        prompt = f"""
        Atue como um(a) nutricionista esportivo(a) especialista em futebol feminino de base e alto rendimento, escrevendo um rascunho de conduta nutricional para ser revisado, editado e aprovado pela nutricionista responsável do clube na plataforma TPM.

        === DADOS DO CHECK-IN DA ATLETA ({checkin.atleta}) ===
        - Nível de risco calculado pelo modelo preventivo: {risco}
        - Sono: {checkin.horas_sono}h (qualidade {checkin.qualidade_sono}/5)
        - Variação de carga semanal: {checkin.variacao_carga_pct}%
        - Esforço percebido (RPE): {checkin.rpe}/10
        - Dor muscular: {checkin.dor_muscular}/5 | Estresse: {checkin.estresse}/5
        - Histórico de lesão nos últimos 6 meses: {"Sim" if checkin.historico_lesao_6m == 1 else "Não"}
        - Fase do ciclo menstrual: {checkin.fase_ciclo}
        - Restrições alimentares: {checkin.restricoes_alimentares}

        === ESTRUTURA OBRIGATÓRIA DA RESPOSTA ===
        Responda em português do Brasil, com linguagem técnica acessível, direta e acolhedora, usando exatamente estes blocos com negrito:

        **Foco Nutricional do Dia:**
        (1 frase curta explicando a prioridade fisiológica com base nos dados).

        **Pré-treino (Energia e Prontidão):**
        - Opção 1: (alimento prático e acessível no Brasil)
        - Opção 2: (alternativa equivalente)

        **Pós-treino (Recuperação Muscular):**
        - Opção 1: (combinação de proteína + carboidrato + composto anti-inflamatório)
        - Opção 2: (alternativa equivalente)

        **Ceia e Suporte ao Sono / Ciclo:**
        - (1 sugestão focada em recuperação neural, magnésio/triptofano ou conforto na fase {checkin.fase_ciclo})

        **Hidratação e Micronutrientes-chave:**
        - (orientação prática de reposição hídrica/eletrolítica e nutrientes prioritários)

        **Nota para a Nutricionista:**
        - (1 ponto breve de atenção clínica para validação profissional)

        === REGRAS ===
        - Use alimentos reais e acessíveis no Brasil.
        - Respeite rigorosamente as restrições alimentares informadas.
        - Não prescreva medicamentos ou dosagens clínicas.
        - Não escreva introduções; vá direto para o primeiro bloco.
        """

        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt,
        )
        return response.text.strip()
    except Exception as e:
        print(f"Aviso: Gemini indisponível temporariamente ({e}). Usando fallback estruturado.")
        return fallback_bonito

@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/analisar-checkin")
def analisar_checkin(dados: CheckInInput):
    # 1. Previsão com o Random Forest
    df_entrada = pd.DataFrame([{
        "horas_sono": dados.horas_sono,
        "qualidade_sono": dados.qualidade_sono,
        "variacao_carga_pct": dados.variacao_carga_pct,
        "rpe": dados.rpe,
        "dor_muscular": dados.dor_muscular,
        "estresse": dados.estresse,
        "historico_lesao_6m": dados.historico_lesao_6m,
        "fase_ciclo": dados.fase_ciclo,
    }])
    df_entrada = pd.get_dummies(df_entrada, columns=["fase_ciclo"])
    df_entrada = df_entrada.reindex(columns=colunas_treino, fill_value=0)

    pred = int(modelo.predict(df_entrada)[0])
    confianca = round(float(max(modelo.predict_proba(df_entrada)[0])) * 100, 1)
    risco_label = mapa_risco[pred]

    # 2. Geração dinâmica do rascunho com Gemini
    rascunho_ia = gerar_rascunho_gemini(dados, risco_label)

    # 3. Salva na fila da nutricionista
    novo_item = {
        "id": len(rascunhos_db) + 1,
        "atleta": dados.atleta,
        "risco": risco_label,
        "confianca_pct": confianca,
        "rascunho_ia": rascunho_ia,
        "texto_aprovado": None,
        "nutricionista": None,
        "status": "pendente"  # pendente -> aprovado
    }
    rascunhos_db.insert(0, novo_item)
    return novo_item

@app.get("/rascunhos-nutricionista")
def listar_rascunhos():
    return rascunhos_db

@app.post("/aprovar-rascunho/{item_id}")
def aprovar_rascunho(item_id: int, dados: AprovacaoInput):
    for item in rascunhos_db:
        if item["id"] == item_id:
            item["texto_aprovado"] = dados.texto_final
            item["nutricionista"] = dados.nutricionista
            item["status"] = "aprovado"
            return item
    raise HTTPException(status_code=404, detail="Rascunho não encontrado")