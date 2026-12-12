import { fireEvent, renderRouter, screen, waitFor } from "expo-router/testing-library";
import { ROASTER_ID, resetServer, server, signInAsRoaster } from "@/test/fake-supabase";

jest.mock("@/lib/supabase", () => jest.requireActual("@/test/fake-supabase"));

beforeEach(resetServer);

async function logIn(email: string, password: string) {
  await fireEvent.changeText(await screen.findByLabelText("Email"), email);
  await fireEvent.changeText(screen.getByLabelText("Password"), password);
  await fireEvent.press(screen.getByRole("button", { name: "Log in" }));
}

describe("signed out", () => {
  it.each(["/", "/my-coffee", "/documents", "/account", "/lots/some-lot"])(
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
    await logIn("sam@littlegull.test", "wrong");

    expect(await screen.findByText("Wrong email or password.")).toBeOnTheScreen();
    expect(screen).toHavePathname("/sign-in");
  });

  it("checks the form before asking the server", async () => {
    await renderRouter("./src/app", { initialUrl: "/" });
    await fireEvent.press(await screen.findByRole("button", { name: "Log in" }));

    expect(await screen.findByText("Enter your password")).toBeOnTheScreen();
  });

  it("opens the tabs after a roaster logs in", async () => {
    server.roasterId = ROASTER_ID;
    await renderRouter("./src/app", { initialUrl: "/" });
    await logIn("sam@littlegull.test", "password123");

    expect(await screen.findByText("Available lots")).toBeOnTheScreen();
    expect(screen).toHavePathname("/");
  });

  it("refuses a login that isn't linked to a roaster business", async () => {
    server.passwords["admin@harvesttown.test"] = "password123";
    await renderRouter("./src/app", { initialUrl: "/" });
    await logIn("admin@harvesttown.test", "password123");

    expect(await screen.findByText(/isn't linked to a roaster business/)).toBeOnTheScreen();
    expect(server.signOuts).toBeGreaterThan(0);
    expect(screen).toHavePathname("/sign-in");
  });
});

describe("signed in", () => {
  beforeEach(signInAsRoaster);

  it("goes straight to the lots tab with a saved session", async () => {
    await renderRouter("./src/app", { initialUrl: "/" });
    expect(await screen.findByText("Available lots")).toBeOnTheScreen();
    expect(screen.getByText(/Little Gull Roasters/)).toBeOnTheScreen();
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
    server.roasterId = null;
    await renderRouter("./src/app", { initialUrl: "/" });
    expect(await screen.findByRole("button", { name: "Log in" })).toBeOnTheScreen();
    expect(server.signOuts).toBeGreaterThan(0);
  });
});
