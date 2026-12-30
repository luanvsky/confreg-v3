// Catálogo de modelos abertos para a análise complementar com IA (opcional).
//
// IMPORTANTE: listar um modelo aqui NÃO significa que ele está disponível.
// O backend fala com um servidor compatível com a API da OpenAI
// (variáveis DEEPSEEK_BASE_URL / DEEPSEEK_API_KEY / DEEPSEEK_MODELS no
// servidor — pode ser DeepSeek, OpenRouter, Groq, Together, Ollama local
// etc.). Um modelo só funciona se o servidor configurado o oferecer;
// os identificadores abaixo seguem o padrão mais comum (OpenRouter).
// Use "Buscar modelos" na tela para ver o que o servidor realmente tem.
//
// O veredito oficial continua sendo o do motor determinístico (sem IA).
// A IA é leitura complementar, só com PDF público ou fictício.

export interface ModeloAberto {
  id: string;
  rotulo: string;
  familia: string;
}

export const MODELOS_ABERTOS: ModeloAberto[] = [
  // DeepSeek
  { id: 'deepseek-chat', rotulo: 'DeepSeek Chat (V3)', familia: 'DeepSeek' },
  { id: 'deepseek-reasoner', rotulo: 'DeepSeek Reasoner (R1)', familia: 'DeepSeek' },
  { id: 'deepseek/deepseek-chat-v3-0324', rotulo: 'DeepSeek V3 (OpenRouter)', familia: 'DeepSeek' },
  { id: 'deepseek/deepseek-r1', rotulo: 'DeepSeek R1 (OpenRouter)', familia: 'DeepSeek' },
  // Llama (Meta)
  { id: 'meta-llama/llama-3.3-70b-instruct', rotulo: 'Llama 3.3 70B', familia: 'Llama' },
  { id: 'meta-llama/llama-3.1-405b-instruct', rotulo: 'Llama 3.1 405B', familia: 'Llama' },
  { id: 'meta-llama/llama-3.1-8b-instruct', rotulo: 'Llama 3.1 8B (leve)', familia: 'Llama' },
  // Qwen (Alibaba)
  { id: 'qwen/qwen-2.5-72b-instruct', rotulo: 'Qwen 2.5 72B', familia: 'Qwen' },
  { id: 'qwen/qwen3-235b-a22b', rotulo: 'Qwen3 235B', familia: 'Qwen' },
  { id: 'qwen/qwen-2.5-coder-32b-instruct', rotulo: 'Qwen 2.5 Coder 32B', familia: 'Qwen' },
  // Mistral
  { id: 'mistralai/mistral-large', rotulo: 'Mistral Large', familia: 'Mistral' },
  { id: 'mistralai/mistral-medium-3', rotulo: 'Mistral Medium 3', familia: 'Mistral' },
  { id: 'mistralai/mistral-small-3.1-24b-instruct', rotulo: 'Mistral Small 3.1 24B', familia: 'Mistral' },
  // Gemma (Google, pesos abertos)
  { id: 'google/gemma-3-27b-it', rotulo: 'Gemma 3 27B', familia: 'Gemma' },
  { id: 'google/gemma-3-12b-it', rotulo: 'Gemma 3 12B (leve)', familia: 'Gemma' },
];

export const FAMILIAS_MODELOS_ABERTOS: string[] = [
  ...new Set(MODELOS_ABERTOS.map((m) => m.familia)),
];
