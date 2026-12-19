import assert from "node:assert/strict";
import { test } from "node:test";
import { BleAdapter, decode, deadline } from "../src/obdService.ts";
test("PID scaling, legacy and counted Mode 03, fragmented payloads and errors", async () => {
  assert.equal(decode("010C", "010C\rSEARCHING...\r41 0C 0D 20\r>").value, 840);
  assert.equal(decode("010D", "410D64>").value, 100);
  assert.equal(decode("0105", "41 05 82>").value, 90);
  assert.equal(decode("0111", "41 11 FF>").value, 100);
  assert.deepEqual(
    decode("03", "43 01 33 00 00 00 00\r43 80 10 C1 00>").codes,
    ["P0133", "B0010", "U0100"],
  );
  assert.deepEqual(
    decode("03", "00A\r0:43 04 01 23 40 01\r1:80 45 C0 01>").codes,
    ["P0123", "C0001", "B0045", "U0001"],
  );
  assert.deepEqual(decode("03", "43 00>").codes, []);
  for (const input of [
    "NO DATA>",
    "UNABLE TO CONNECT>",
    "43 02 01 33>",
    "43 04 00 12\r2:00 12>",
  ])
    assert.throws(() => decode("03", input));
  assert.throws(() => decode("04", "7F 04 22>"));
  assert.throws(() => decode("010C", "41 0D 12>"));
  await assert.rejects(deadline(new Promise(() => {}), 10, "ELM"), /timed out/);
});
for (const profile of ["0000fff0", "000018f0", "6e400001"])
  test(
    "Fragmented BLE notifications and write acknowledgement " + profile,
    async () => {
      const device = new EventTarget(),
        rx = new EventTarget();
      let disconnect = 0,
        writes = 0;
      const attr = profile === "0000fff0";
      Object.assign(rx, {
        properties: { notify: true },
        startNotifications: async () => {},
      });
      const tx = {
        properties: { write: attr, writeWithoutResponse: !attr },
        [attr ? "writeValueWithResponse" : "writeValueWithoutResponse"]: async (
          data,
        ) => {
          writes++;
          assert.equal(new TextDecoder().decode(data), "010C\r");
          for (const chunk of ["41 0", "C 0D 20\r", ">"]) {
            rx.value = new DataView(new TextEncoder().encode(chunk).buffer);
            rx.dispatchEvent(new Event("characteristicvaluechanged"));
          }
          await new Promise((r) => setTimeout(r, 25));
        },
      };
      device.gatt = {
        connect: async () => device.gatt,
        disconnect() {
          disconnect++;
        },
        async getPrimaryService(uuid) {
          if (!uuid.startsWith(profile)) throw Error("Unsupported");
          return { getCharacteristics: async () => [rx, tx] };
        },
      };
      Object.defineProperty(navigator, "bluetooth", {
        configurable: true,
        value: {
          async requestDevice({ optionalServices }) {
            assert.equal(optionalServices.length, 3);
            return device;
          },
        },
      });
      const ble = new BleAdapter();
      let lost = 0;
      await ble.connect(() => lost++);
      const result = ble.exchange("010C");
      await assert.rejects(ble.exchange("010C"), /busy/);
      assert.equal(await result, "41 0C 0D 20\r>");
      assert.equal(writes, 1);
      device.dispatchEvent(new Event("gattserverdisconnected"));
      ble.close();
      device.dispatchEvent(new Event("gattserverdisconnected"));
      assert.equal(disconnect, 1);
      assert.equal(lost, 1);
    },
  );
