import { fireEvent, renderRouter, screen, within } from "expo-router/testing-library";
import { CATALOGUE } from "@/test/lots";

// A pretend Supabase with a logged-in Little Gull login. Tests choose what
// the catalogue query returns.
const mockServer = {
  catalogue: [] as unknown[],
  fail: false,
  requests: 0,
};

jest.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: { user: { email: "sam@littlegull.test" } } } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => ({ error: null }),
    },
    rpc: async () => ({ data: "little-gull" }),
    from: (table: string) => ({
      select: () => {
        if (table === "lot_catalogue") {
          mockServer.requests += 1;
          return Promise.resolve(
            mockServer.fail
              ? { data: null, error: { message: "network down" } }
              : { data: mockServer.catalogue, error: null },
          );
        }
        return {
          eq: (_column: string, id: string) => ({
            maybeSingle: async () => ({ data: { id, business_name: "Little Gull Coffee" } }),
          }),
        };
      },
    }),
  },
}));

beforeEach(() => {
  mockServer.catalogue = CATALOGUE;
  mockServer.fail = false;
  mockServer.requests = 0;
});

const lotCards = () => screen.getAllByLabelText(/bags free/);

it("lists every lot with its stage, bags and timing, sold-out lots last", async () => {
  await renderRouter("./src/app", { initialUrl: "/" });

  expect(await screen.findByText("Huila · Washed Caturra")).toBeOnTheScreen();
  const cards = lotCards();
  expect(cards).toHaveLength(5);
  expect(within(cards[1]).getByText("On the water")).toBeOnTheScreen();
  expect(within(cards[1]).getByText("SCA 86 · ETA 8 Jan")).toBeOnTheScreen();
  expect(within(cards[0]).getByText("In AU store")).toBeOnTheScreen();
  expect(within(cards[4]).getByText("Sold out")).toBeOnTheScreen();
});

it("shows real counts on the filter chips and filters by stage", async () => {
  await renderRouter("./src/app", { initialUrl: "/" });
  await screen.findByText("Huila · Washed Caturra");

  expect(screen.getByRole("tab", { name: "All, 5 lots" })).toBeSelected();
  expect(screen.getByRole("tab", { name: "On the water, 1 lot" })).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole("tab", { name: "In Colombia, 2 lots" }));

  expect(screen.getByRole("tab", { name: "In Colombia, 2 lots" })).toBeSelected();
  expect(lotCards()).toHaveLength(2);
  expect(screen.queryByText("Huila · Washed Caturra")).not.toBeOnTheScreen();
});

it("searches, updating the chip counts, and offers a way back when nothing matches", async () => {
  await renderRouter("./src/app", { initialUrl: "/" });
  await screen.findByText("Huila · Washed Caturra");

  await fireEvent.changeText(screen.getByLabelText("Search lots"), "narino");
  expect(lotCards()).toHaveLength(1);
  expect(screen.getByRole("tab", { name: "All, 1 lot" })).toBeOnTheScreen();

  await fireEvent.changeText(screen.getByLabelText("Search lots"), "geisha");
  expect(screen.getByText("No lots match")).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole("button", { name: "Show all lots" }));
  expect(lotCards()).toHaveLength(5);
});

it("says so when there are no lots on offer", async () => {
  mockServer.catalogue = [];
  await renderRouter("./src/app", { initialUrl: "/" });

  expect(await screen.findByText("No lots on offer right now")).toBeOnTheScreen();
});

it("shows an error with a retry that loads the lots", async () => {
  mockServer.fail = true;
  await renderRouter("./src/app", { initialUrl: "/" });

  expect(await screen.findByText("Couldn't load the lots")).toBeOnTheScreen();

  mockServer.fail = false;
  await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Huila · Washed Caturra")).toBeOnTheScreen();
});
