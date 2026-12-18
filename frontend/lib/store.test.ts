import { act } from "react";
import { useAuthStore, useUIStore, useMovieStore } from "./store";

describe("useAuthStore", () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, token: null });
    localStorage.clear();
  });

  test("sets auth state", () => {
    const { setAuth } = useAuthStore.getState();
    act(() => {
      setAuth({ id: "1", email: "test@test.com", name: "Test" }, "token123");
    });
    const state = useAuthStore.getState();
    expect(state.user).toEqual({ id: "1", email: "test@test.com", name: "Test" });
    expect(state.token).toBe("token123");
    expect(localStorage.getItem("access_token")).toBe("token123");
  });

  test("clears auth state", () => {
    const { setAuth, clearAuth } = useAuthStore.getState();
    act(() => {
      setAuth({ id: "1", email: "test@test.com" }, "token123");
      clearAuth();
    });
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
    expect(localStorage.getItem("access_token")).toBeNull();
  });
});

describe("useUIStore", () => {
  beforeEach(() => {
    useUIStore.setState({ sidebarOpen: false, searchOpen: false });
  });

  test("toggles sidebar", () => {
    const { toggleSidebar, sidebarOpen } = useUIStore.getState();
    expect(sidebarOpen).toBe(false);
    act(() => toggleSidebar());
    expect(useUIStore.getState().sidebarOpen).toBe(true);
    act(() => toggleSidebar());
    expect(useUIStore.getState().sidebarOpen).toBe(false);
  });

  test("sets sidebar explicitly", () => {
    const { setSidebarOpen } = useUIStore.getState();
    act(() => setSidebarOpen(true));
    expect(useUIStore.getState().sidebarOpen).toBe(true);
    act(() => setSidebarOpen(false));
    expect(useUIStore.getState().sidebarOpen).toBe(false);
  });
});

describe("useMovieStore", () => {
  beforeEach(() => {
    useMovieStore.setState({ recentSearches: [] });
    localStorage.clear();
  });

  test("adds recent search", () => {
    const { addRecentSearch, recentSearches } = useMovieStore.getState();
    act(() => addRecentSearch("query 1"));
    expect(useMovieStore.getState().recentSearches).toEqual(["query 1"]);
    act(() => addRecentSearch("query 2"));
    expect(useMovieStore.getState().recentSearches).toEqual(["query 2", "query 1"]);
  });

  test("removes duplicates", () => {
    const { addRecentSearch } = useMovieStore.getState();
    act(() => addRecentSearch("query 1"));
    act(() => addRecentSearch("query 1"));
    expect(useMovieStore.getState().recentSearches).toEqual(["query 1"]);
  });

  test("limits to 10 items", () => {
    const { addRecentSearch } = useMovieStore.getState();
    for (let i = 0; i < 15; i++) {
      act(() => addRecentSearch(`query ${i}`));
    }
    expect(useMovieStore.getState().recentSearches.length).toBe(10);
  });

  test("clears recent searches", () => {
    const { addRecentSearch, clearRecentSearches } = useMovieStore.getState();
    act(() => addRecentSearch("query 1"));
    act(() => clearRecentSearches());
    expect(useMovieStore.getState().recentSearches).toEqual([]);
  });
});