export const SET_GLOBALS_EVENT_TYPE = "openai:set_globals";

export interface OpenAiGlobals {
  widgetState: any;
  setWidgetState: (state: any) => void;
  maxHeight?: number;
  toolOutput?: any;
  [key: string]: any;
}

export interface SetGlobalsEvent extends CustomEvent {
  detail: {
    globals: Partial<OpenAiGlobals>;
  };
}

declare global {
  interface Window {
    openai: OpenAiGlobals;
  }
}
