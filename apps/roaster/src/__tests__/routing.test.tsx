import { fireEvent, renderRouter, screen, waitFor } from "expo-router/testing-library";

// A pretend Supabase: tests choose whether a session is saved and which
// roaster business (if any) the login belongs to.
const mockServer = {
  savedSession: null as null | { user: { email: string } },
  roasterId: null as string | null,
  signOut: jest.fn(),
};

jest.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: mockServer.savedSession } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signInWithPassword: async ({ password }: { password: string }) => {
        if (password !== "password123") {
          return { error: { code: "invalid_credentials" } };
        }
        mockServer.savedSession = { user: { email: "sam@littlegull.test" } };
        return { error: null };
      },
      signOut: async () => {
        mockServer.signOut();
        mockServer.savedSession = null;
        return { error: null };
      },
    },
    rpc: async () => ({ data: mockServer.savedSession ? mockServer.roasterId : null }),
    from: (table: string) => ({
      select: () =>
        table === "lot_catalogue"
          ? Promise.resolve({ data: [], error: null })
          : {
              eq: (_column: string, id: string) => ({
                maybeSingle: async () => ({ data: { id, business_name: "Little Gull Coffee" } }),
              }),
            },
    }),
  },
}));

const LITTLE_GULL = "20000000-0000-4000-8000-000000000001";

beforeEach(() => {
  mockServer.savedSession = null;
  mockServer.roasterId = null;
  mockServer.signOut.mockClear();
});

describe("signed out", () => {
  it.each(["/", "/my-coffee", "/documents", "/account"])(
    "%s sends you to the login screen",
    async (url) => {
      await renderRouter("./src/app", { initialUrl: url });
      expect(await screen.findByRole("button", { name: "Log in" })).toBeOnTheScreen();
      expect(screen).toHavePathname("/sign-in");
      expect(screen.queryByText("Available lots")).not.toBeOnTheScreen();
      expect(screen.queryByText("My coffee")).not.toBeOnTheScreen();
    },
  );

  it("shows an error for a wrong password and stays on the login screen", async () => {
    await renderRouter("./src/app", { initialUrl: "/" });
    await fireEvent.changeText(await screen.findByLabelText("Email"), "sam@littlegull.test");
    await fireEvent.changeText(screen.getByLabelText("Password"), "wrong");
    await fireEvent.press(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByText("Wrong email or password.")).toBeOnTheScreen();
    expect(screen).toHavePathname("/sign-in");
  });

  it("checks the form before asking the server", async () => {
    await renderRouter("./src/app", { initialUrl: "/" });
    await fireEvent.press(await screen.findByRole("button", { name: "Log in" }));

    expect(await screen.findByText("Enter your password")).toBeOnTheScreen();
  });

  it("opens the tabs after a roaster logs in", async () => {
    mockServer.roasterId = LITTLE_GULL;
    await renderRouter("./src/app", { initialUrl: "/" });
    await fireEvent.changeText(await screen.findByLabelText("Email"), "sam@littlegull.test");
    await fireEvent.changeText(screen.getByLabelText("Password"), "password123");
    await fireEvent.press(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByText("Available lots")).toBeOnTheScreen();
    expect(screen).toHavePathname("/");
  });

  it("refuses a login that isn't linked to a roaster business", async () => {
    await renderRouter("./src/app", { initialUrl: "/" });
    await fireEvent.changeText(await screen.findByLabelText("Email"), "admin@harvesttown.test");
    await fireEvent.changeText(screen.getByLabelText("Password"), "password123");
    await fireEvent.press(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByText(/isn't linked to a roaster business/)).toBeOnTheScreen();
    expect(mockServer.signOut).toHaveBeenCalled();
    expect(screen).toHavePathname("/sign-in");
  });
});

describe("signed in", () => {
  beforeEach(() => {
    mockServer.savedSession = { user: { email: "sam@littlegull.test" } };
    mockServer.roasterId = LITTLE_GULL;
  });

  it("goes straight to the lots tab with a saved session", async () => {
    await renderRouter("./src/app", { initialUrl: "/" });
    expect(await screen.findByText("Available lots")).toBeOnTheScreen();
    expect(screen.getByText(/Little Gull Coffee/)).toBeOnTheScreen();
  });

  it("can't open the login screen", async () => {
    await renderRouter("./src/app", { initialUrl: "/sign-in" });
    expect(await screen.findByText("Available lots")).toBeOnTheScreen();
    expect(screen).toHavePathname("/");
  });

  it("logs out from the account screen and lands on login", async () => {
    await renderRouter("./src/app", { initialUrl: "/account" });
    await fireEvent.press(await screen.findByRole("button", { name: "Log out" }));

    expect(await screen.findByRole("button", { name: "Log in" })).toBeOnTheScreen();
    await waitFor(() => expect(screen).toHavePathname("/sign-in"));
  });

  it("signs out a saved session that no longer belongs to a roaster", async () => {
    mockServer.roasterId = null;
    await renderRouter("./src/app", { initialUrl: "/" });
    expect(await screen.findByRole("button", { name: "Log in" })).toBeOnTheScreen();
    expect(mockServer.signOut).toHaveBeenCalled();
  });
});
