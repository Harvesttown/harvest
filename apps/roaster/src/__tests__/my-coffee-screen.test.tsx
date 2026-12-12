import { fireEvent, renderRouter, screen, waitFor } from "expo-router/testing-library";
import { resetServer, server, signInAsRoaster } from "@/test/fake-supabase";
import { ANTIOQUIA_CONTRACT, CAUCA_UNFIXED, HUILA_HOLD, TOLIMA_CONTRACT } from "@/test/my-coffee";

jest.mock("@/lib/supabase", () => jest.requireActual("@/test/fake-supabase"));

beforeEach(() => {
  resetServer();
  signInAsRoaster();
  server.tables.my_coffee_totals = [{ on_hold: 10, in_transit: 70, in_store: 40, delivered: 60 }];
  server.tables.my_contracts = [ANTIOQUIA_CONTRACT, CAUCA_UNFIXED, TOLIMA_CONTRACT].map((c) => ({
    ...c,
  }));
  server.tables.reservations = [{ ...HUILA_HOLD, status: "held" }];
});

const openMyCoffee = () => renderRouter("./src/app", { initialUrl: "/my-coffee" });

it("shows the totals from the database and every hold and contract", async () => {
  await openMyCoffee();

  expect(await screen.findByLabelText("On hold: 10 bags")).toBeOnTheScreen();
  expect(screen.getByLabelText("In transit: 70 bags")).toBeOnTheScreen();
  expect(screen.getByLabelText("In store: 40 bags")).toBeOnTheScreen();
  expect(screen.getByLabelText("Delivered: 60 bags")).toBeOnTheScreen();

  expect(
    screen.getByRole("link", { name: /Huila · Washed Caturra.*On hold 47h/ }),
  ).toBeOnTheScreen();
  expect(screen.getByText("Awaiting contract")).toBeOnTheScreen();
  expect(screen.getByText("60 delivered · 30 left · 10 on the way")).toBeOnTheScreen();
  expect(screen.getByText("ETA 8 Jan 2027")).toBeOnTheScreen();
  expect(screen.getByText("Ships Jan 2027")).toBeOnTheScreen();
});

it("reminds about C + differential and asks to fix the price", async () => {
  server.rpc.request_price_fix = ({ p_contract_id }) => {
    server.tables.my_contracts.find((c) => c.id === p_contract_id)!.fix_requested = true;
    return { data: null, error: null };
  };
  await openMyCoffee();

  expect(
    await screen.findByText("1 contract still on C + differential. Fix your price before release."),
  ).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "Fix" }));

  expect(await screen.findByText("Lot CAU-2701-01 · 40 bags · C + 140¢/lb")).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText("Note (optional)"), "Fix by Friday");
  await fireEvent.press(screen.getByRole("button", { name: "Ask to fix the price" }));

  expect(
    await screen.findByText("Price fix asked for on 1 contract. We'll confirm the price here."),
  ).toBeOnTheScreen();
  expect(screen.getByText("Price fix asked for")).toBeOnTheScreen();
  expect(server.calls).toContainEqual({
    name: "request_price_fix",
    args: { p_contract_id: "c-cauca", p_note: "Fix by Friday" },
  });
});

it("releases bags from the warehouse, up to what's left", async () => {
  server.rpc.request_release = (args) => {
    const contract = server.tables.my_contracts.find((c) => c.id === args.p_contract_id)!;
    contract.bags_left = (contract.bags_left as number) - (args.p_bags as number);
    contract.releasing_bags = (contract.releasing_bags as number) + (args.p_bags as number);
    return { data: null, error: null };
  };
  await openMyCoffee();
  await fireEvent.press(await screen.findByRole("button", { name: "Release bags" }));

  expect(await screen.findByRole("button", { name: "Release 30 bags" })).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: "One bag more" })).toBeDisabled();
  await fireEvent.changeText(screen.getByLabelText("Bags to release"), "12");
  await fireEvent(screen.getByLabelText("Bags to release"), "blur");
  await fireEvent.press(screen.getByRole("radio", { name: "Pickup" }));
  const [, second] = screen.getAllByRole("radio", { name: /^(Mon|Tue|Wed|Thu|Fri) / });
  await fireEvent.press(second!);
  await fireEvent.press(screen.getByRole("button", { name: "Release 12 bags" }));

  expect(await screen.findByText("60 delivered · 18 left · 22 on the way")).toBeOnTheScreen();
  const call = server.calls.find((c) => c.name === "request_release")!;
  expect(call.args).toMatchObject({ p_contract_id: "c-tolima", p_bags: 12, p_method: "pickup" });
  expect(call.args.p_preferred_on).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});

it("shows the database's reason when a release is refused", async () => {
  server.rpc.request_release = () => ({
    data: null,
    error: { code: "HT016", message: "Only 5 bags left on this contract" },
  });
  await openMyCoffee();
  await fireEvent.press(await screen.findByRole("button", { name: "Release bags" }));
  await fireEvent.press(await screen.findByRole("button", { name: "Release 30 bags" }));

  expect(
    await screen.findByText(
      "Only 5 bags left on this contract. Someone at your business may have just asked for some.",
    ),
  ).toBeOnTheScreen();
});

it("doesn't offer release until the coffee is in store and the price is fixed", async () => {
  server.tables.my_contracts = [{ ...CAUCA_UNFIXED }, { ...ANTIOQUIA_CONTRACT }];
  await openMyCoffee();
  await screen.findByText("ETA 8 Jan 2027");
  expect(screen.queryByRole("button", { name: "Release bags" })).not.toBeOnTheScreen();
  expect(screen.getByRole("button", { name: "Fix price" })).toBeOnTheScreen();
});

it("says so when there's no coffee yet", async () => {
  server.tables.my_coffee_totals = [];
  server.tables.my_contracts = [];
  server.tables.reservations = [];
  await openMyCoffee();

  expect(await screen.findByText("No coffee yet")).toBeOnTheScreen();
  expect(screen.getByLabelText("On hold: 0 bags")).toBeOnTheScreen();
});

it("shows an error with a retry", async () => {
  server.failing.add("my_contracts");
  await openMyCoffee();
  expect(await screen.findByText("Couldn't load your coffee")).toBeOnTheScreen();

  server.failing.clear();
  await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
  await waitFor(() => expect(screen.getByLabelText("On hold: 10 bags")).toBeOnTheScreen());
});

/** Pretend the phone's text size setting is `fontScale` (1 = normal). */
function withTextSize(fontScale: number) {
  const ReactNative = jest.requireActual<typeof import("react-native")>("react-native");
  return jest
    .spyOn(ReactNative, "useWindowDimensions")
    .mockReturnValue({ width: 390, height: 844, scale: 3, fontScale });
}

it("puts the totals two per row when the phone uses large text", async () => {
  const spy = withTextSize(2);
  try {
    await openMyCoffee();
    expect(await screen.findByLabelText("On hold: 10 bags")).toHaveStyle({ flexBasis: "45%" });
  } finally {
    spy.mockRestore();
  }
});

it("keeps the totals in one row at normal text size", async () => {
  const spy = withTextSize(1);
  try {
    await openMyCoffee();
    expect(await screen.findByLabelText("On hold: 10 bags")).toHaveStyle({ flexBasis: "20%" });
  } finally {
    spy.mockRestore();
  }
});
