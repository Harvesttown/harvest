import { defaultThemeName, isThemeName, type Theme, type ThemeName, themes } from "@harvesttown/ui";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { secureStorage } from "./secure-storage";

const STORAGE_KEY = "harvesttown.theme";

interface ThemeState {
  theme: Theme;
  setThemeName(name: ThemeName): void;
}

const ThemeContext = createContext<ThemeState>({
  theme: themes[defaultThemeName],
  setThemeName: () => {},
});

/** The chosen colour theme, remembered on this device. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [name, setName] = useState<ThemeName>(defaultThemeName);

  useEffect(() => {
    secureStorage.getItem(STORAGE_KEY).then((saved) => {
      if (isThemeName(saved)) setName(saved);
    });
  }, []);

  const setThemeName = useCallback((next: ThemeName) => {
    setName(next);
    void secureStorage.setItem(STORAGE_KEY, next);
  }, []);

  const value = useMemo(() => ({ theme: themes[name], setThemeName }), [name, setThemeName]);
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme(): ThemeState {
  return useContext(ThemeContext);
}
