import { ref } from "vue";

export interface ToolLogEntry {
  id: string;
  timestamp: number;
  name: string;
  params: any;
  result?: any;
  error?: any;
  status: 'pending' | 'success' | 'error';
}

const toolLogs = ref<ToolLogEntry[]>([]);

export function useToolLog() {
  const addLog = (entry: Omit<ToolLogEntry, 'id' | 'timestamp'>) => {
    const id = crypto.randomUUID();
    const timestamp = Date.now();
    const newEntry: ToolLogEntry = {
        ...entry,
        id,
        timestamp
    };
    toolLogs.value.unshift(newEntry);
    return id;
  };

  const updateLog = (id: string, update: Partial<ToolLogEntry>) => {
    const index = toolLogs.value.findIndex(l => l.id === id);
    if (index !== -1) {
      toolLogs.value[index] = { ...toolLogs.value[index], ...update };
    }
  };

  const clearLogs = () => {
    toolLogs.value = [];
  };

  return {
    toolLogs,
    addLog,
    updateLog,
    clearLogs
  };
}


