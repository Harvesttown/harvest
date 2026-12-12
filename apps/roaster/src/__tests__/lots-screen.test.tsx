import { fireEvent, renderRouter, screen, within } from "expo-router/testing-library";
import { resetServer, server, signInAsRoaster } from "@/test/fake-supabase";
import { CATALOGUE } from "@/test/lots";

jest.mock("@/lib/supabase", () => jest.requireActual("@/test/fake-supabase"));

beforeEach(() => {
  resetServer();
  signInAsRoaster();
  server.tables.lot_catalogue = CATALOGUE;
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
  server.tables.lot_catalogue = [];
  await renderRouter("./src/app", { initialUrl: "/" });

  expect(await screen.findByText("No lots on offer right now")).toBeOnTheScreen();
});

it("shows an error with a retry that loads the lots", async () => {
  server.failing.add("lot_catalogue");
  await renderRouter("./src/app", { initialUrl: "/" });

  expect(await screen.findByText("Couldn't load the lots")).toBeOnTheScreen();

  server.failing.clear();
  await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Huila · Washed Caturra")).toBeOnTheScreen();
});
