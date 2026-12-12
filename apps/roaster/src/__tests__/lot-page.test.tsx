import { fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { resetServer, ROASTER_ID, server, signInAsRoaster } from "@/test/fake-supabase";
import { CATALOGUE, HUILA } from "@/test/lots";

jest.mock("@/lib/supabase", () => jest.requireActual("@/test/fake-supabase"));

const IN_TWO_DAYS = new Date(Date.now() + 48 * 3600_000).toISOString();

/** A pretend reserve_bags that takes stock the way the database does. */
function fakeReserve(args: Record<string, unknown>) {
  const lot = server.tables.lot_catalogue.find((row) => row.id === args.p_lot_id)!;
  const bags = args.p_bags as number;
  if ((lot.free_bags as number) < bags) {
    return { data: null, error: { code: "HT001", message: `Only ${lot.free_bags} bags left` } };
  }
  lot.free_bags = (lot.free_bags as number) - bags;
  const hold = {
    id: `hold-${server.tables.reservations.length + 1}`,
    lot_id: lot.id,
    roaster_id: ROASTER_ID,
    bags,
    status: "held",
    expires_at: IN_TWO_DAYS,
    pricing_type: args.p_pricing_type,
    price_aud_per_kg: lot.price_aud_per_kg,
    differential_usc_per_lb: lot.differential_usc_per_lb,
  };
  server.tables.reservations.push(hold);
  return { data: hold, error: null };
}

beforeEach(() => {
  resetServer();
  signInAsRoaster();
  server.tables.lot_catalogue = CATALOGUE.map((lot) => ({ ...lot }));
  server.rpc.reserve_bags = fakeReserve;
});

const openHuila = () => renderRouter("./src/app", { initialUrl: `/lots/${HUILA.id}` });
const reserveButton = () => screen.getByRole("button", { name: /^Reserve \d+ bags?$/ });

it("opens from the catalogue and shows the lot as in the mockup", async () => {
  await renderRouter("./src/app", { initialUrl: "/" });
  await fireEvent.press(await screen.findByRole("link", { name: /Huila · Washed Caturra/ }));

  expect(await screen.findByText("Lot HUI-2611-01")).toBeOnTheScreen();
  expect(screen.getByText("Finca El Mirador · 1,750 masl · SCA 86")).toBeOnTheScreen();
  expect(screen.getByText("Panela, red apple, milk chocolate")).toBeOnTheScreen();
  expect(screen.getByLabelText("Bought at farm, done, 2 Sep 2026")).toBeOnTheScreen();
  expect(screen.getByLabelText("Left Buenaventura, done, 20 Nov 2026")).toBeOnTheScreen();
  expect(screen.getByLabelText("On the water, current stage, Now")).toBeOnTheScreen();
  expect(screen.getByLabelText("Adelaide warehouse, to come, ETA 8 Jan 2027")).toBeOnTheScreen();
  expect(screen.getByText("A$21.50/kg")).toBeOnTheScreen();
  expect(screen.getByText("Held for 48 hours while we confirm your contract")).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole("button", { name: "Back to lots" }));
  expect(await screen.findByText("Available lots")).toBeOnTheScreen();
});

it("keeps the bag count between the minimum and the bags left", async () => {
  server.tables.lot_catalogue[0]!.min_bags = 5;
  await openHuila();

  expect(await screen.findByRole("button", { name: "Reserve 5 bags" })).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: "One bag fewer" })).toBeDisabled();
  expect(screen.getByText("Minimum order 5 bags.")).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole("button", { name: "One bag more" }));
  expect(reserveButton()).toHaveAccessibleName("Reserve 6 bags");

  await fireEvent.changeText(screen.getByLabelText("Bags to reserve"), "999");
  await fireEvent(screen.getByLabelText("Bags to reserve"), "blur");
  expect(reserveButton()).toHaveAccessibleName("Reserve 46 bags");
  expect(screen.getByRole("button", { name: "One bag more" })).toBeDisabled();
});

it("reserves at the fixed price and shows the hold with its end time", async () => {
  await openHuila();
  await fireEvent.press(await screen.findByRole("button", { name: "One bag more" }));
  await fireEvent.press(screen.getByRole("button", { name: "One bag more" }));
  await fireEvent.press(reserveButton());

  expect(await screen.findByText(/Reserved: 3 bags held for you/)).toBeOnTheScreen();
  expect(screen.getByText(/^Until /)).toBeOnTheScreen();
  expect(screen.getByText(/47 h 5\d m left|48 h 0 m left/)).toBeOnTheScreen();
  expect(screen.getByText(/43/)).toBeOnTheScreen(); // free bags after the hold
  expect(server.calls).toContainEqual({
    name: "reserve_bags",
    args: { p_lot_id: HUILA.id, p_bags: 3, p_pricing_type: "fixed" },
  });
});

it("can reserve on C + differential instead", async () => {
  await openHuila();
  await fireEvent.press(await screen.findByRole("radio", { name: "C + differential" }));

  expect(screen.getByText("C + 85¢/lb")).toBeOnTheScreen();
  await fireEvent.press(reserveButton());

  expect(await screen.findByText(/held for you/)).toBeOnTheScreen();
  expect(server.calls.at(-1)?.args.p_pricing_type).toBe("differential");
});

it("explains when someone else just took the bags, and refreshes the stock", async () => {
  await openHuila();
  await fireEvent.changeText(await screen.findByLabelText("Bags to reserve"), "10");
  await fireEvent(screen.getByLabelText("Bags to reserve"), "blur");
  // Another roaster reserves 44 bags in the meantime.
  server.tables.lot_catalogue[0]!.free_bags = 2;

  await fireEvent.press(reserveButton());

  expect(
    await screen.findByText("Someone has just reserved some of these bags. Only 2 are left now."),
  ).toBeOnTheScreen();
  expect(reserveButton()).toHaveAccessibleName("Reserve 2 bags");
  expect(screen.queryByText(/held for you/)).not.toBeOnTheScreen();
});

it("shows sold out when the last bags were just taken", async () => {
  await openHuila();
  await screen.findByRole("button", { name: "Reserve 1 bag" });
  server.tables.lot_catalogue[0]!.free_bags = 0;

  await fireEvent.press(reserveButton());

  expect(
    await screen.findByText("Someone has just reserved the last bags of this lot."),
  ).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: "Sold out" })).toBeDisabled();
});

it("cancels a hold after asking", async () => {
  server.tables.reservations.push({
    id: "hold-1",
    lot_id: HUILA.id,
    status: "held",
    bags: 4,
    expires_at: IN_TWO_DAYS,
    pricing_type: "fixed",
    price_aud_per_kg: 21.5,
    differential_usc_per_lb: 85,
  });
  server.rpc.cancel_reservation = ({ p_reservation_id }) => {
    server.tables.reservations = server.tables.reservations.filter(
      (row) => row.id !== p_reservation_id,
    );
    return { data: null, error: null };
  };
  await openHuila();

  expect(await screen.findByText("4 bags held for you")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "Cancel hold" }));
  await fireEvent.press(screen.getByRole("button", { name: "Yes, cancel" }));

  await screen.findByRole("button", { name: "Reserve 1 bag" });
  expect(screen.queryByText("4 bags held for you")).not.toBeOnTheScreen();
  expect(server.calls).toContainEqual({
    name: "cancel_reservation",
    args: { p_reservation_id: "hold-1" },
  });
});

it("requests a sample with a note, once", async () => {
  server.rpc.request_sample = ({ p_lot_id, p_note }) => {
    const row = { id: "s1", lot_id: p_lot_id, status: "open", note: p_note, created_at: "x" };
    server.tables.sample_requests.push(row);
    return { data: row, error: null };
  };
  await openHuila();
  await fireEvent.press(await screen.findByRole("button", { name: "Request sample" }));
  await fireEvent.changeText(screen.getByLabelText("Note (optional)"), "To Hindmarsh please");
  await fireEvent.press(screen.getByRole("button", { name: "Send request" }));

  expect(await screen.findByRole("button", { name: "Sample requested" })).toBeDisabled();
  expect(server.calls).toContainEqual({
    name: "request_sample",
    args: { p_lot_id: HUILA.id, p_note: "To Hindmarsh please" },
  });
});

it("uses the business's own hold length", async () => {
  server.tables.roasters[0]!.hold_hours = 72;
  await openHuila();
  expect(
    await screen.findByText("Held for 72 hours while we confirm your contract"),
  ).toBeOnTheScreen();
});

it("says so when the lot is no longer on offer", async () => {
  await renderRouter("./src/app", { initialUrl: "/lots/gone" });
  expect(await screen.findByText("This lot isn't on offer any more")).toBeOnTheScreen();
});

it("shows only the business's own holds on this lot", async () => {
  server.tables.reservations.push({
    id: "other-lot",
    lot_id: "narino",
    status: "held",
    bags: 9,
    expires_at: IN_TWO_DAYS,
    pricing_type: "fixed",
    price_aud_per_kg: 20.8,
    differential_usc_per_lb: null,
  });
  await openHuila();
  await screen.findByRole("button", { name: "Reserve 1 bag" });
  expect(screen.queryByText(/held for you/)).not.toBeOnTheScreen();
});
