/** Web build only (used to test the screens in a browser): localStorage with the same async shape. The community AsyncStorage web build fails to start under Metro. */
export const storage = {
  getItem: async (k: string) => window.localStorage.getItem(k),
  setItem: async (k: string, v: string) => { window.localStorage.setItem(k, v); },
  removeItem: async (k: string) => { window.localStorage.removeItem(k); },
};
