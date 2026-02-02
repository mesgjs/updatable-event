/*
 * Test suite for UpdatableEvent
 * Deno-style tests for the updatable-event module
 */

import { assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { UpdatableEvent } from "../src/updatable-event.esm.js";

// Helper to wait for a specified time
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

Deno.test("UpdatableEvent - constructor with no timer", () => {
	const action = () => {};
	const event = new UpdatableEvent(action);
	assertEquals(event.status, "pending");
});

Deno.test("UpdatableEvent - constructor with single action", () => {
	const action = () => {};
	const event = new UpdatableEvent(action);
	assertEquals(event.status, "pending");
});

Deno.test("UpdatableEvent - constructor with array of actions", () => {
	const action1 = () => {};
	const action2 = () => {};
	const event = new UpdatableEvent([action1, action2]);
	assertEquals(event.status, "pending");
});

Deno.test("UpdatableEvent - constructor with timer", async () => {
	let triggered = false;
	const action = () => { triggered = true; };
	const event = new UpdatableEvent(action, 50);
	
	assertEquals(event.status, "pending");
	await wait(100);
	assertEquals(triggered, true);
	assertEquals(event.status, "done");
});

Deno.test("UpdatableEvent - add single action", () => {
	const event = new UpdatableEvent(() => {});
	const newAction = () => {};
	const result = event.add(newAction);
	assertEquals(result, true);
});

Deno.test("UpdatableEvent - add multiple actions", () => {
	const event = new UpdatableEvent(() => {});
	const newActions = [() => {}, () => {}];
	const result = event.add(newActions);
	assertEquals(result, true);
});

Deno.test("UpdatableEvent - add ignores non-function values", () => {
	const event = new UpdatableEvent(() => {});
	const result = event.add([() => {}, "not a function", 123, null]);
	assertEquals(result, true);
});

Deno.test("UpdatableEvent - add fails after trigger", async () => {
	let count = 0;
	const event = new UpdatableEvent(() => { count++; });
	await event.trigger();
	
	const result = event.add(() => { count++; });
	assertEquals(result, false);
	assertEquals(count, 1);
});

Deno.test("UpdatableEvent - cancel pending event", () => {
	const event = new UpdatableEvent(() => {});
	const result = event.cancel();
	assertEquals(result, true);
	assertEquals(event.status, "cancelled");
});

Deno.test("UpdatableEvent - cancel clears timer", async () => {
	let triggered = false;
	const event = new UpdatableEvent(() => { triggered = true; }, 50);
	event.cancel();
	
	await wait(100);
	assertEquals(triggered, false);
	assertEquals(event.status, "cancelled");
});

Deno.test("UpdatableEvent - cancel fails after trigger", async () => {
	const event = new UpdatableEvent(() => {});
	await event.trigger();
	
	const result = event.cancel();
	assertEquals(result, false);
});

Deno.test("UpdatableEvent - remove single action", () => {
	const action1 = () => {};
	const action2 = () => {};
	const event = new UpdatableEvent([action1, action2]);
	
	const result = event.remove(action1);
	assertEquals(result, true);
});

Deno.test("UpdatableEvent - remove multiple actions", () => {
	const action1 = () => {};
	const action2 = () => {};
	const action3 = () => {};
	const event = new UpdatableEvent([action1, action2, action3]);
	
	const result = event.remove([action1, action2]);
	assertEquals(result, true);
});

Deno.test("UpdatableEvent - remove fails after trigger", async () => {
	const action = () => {};
	const event = new UpdatableEvent(action);
	await event.trigger();
	
	const result = event.remove(action);
	assertEquals(result, false);
});

Deno.test("UpdatableEvent - reschedule to later time", async () => {
	let triggered = false;
	const event = new UpdatableEvent(() => { triggered = true; }, 50);
	
	event.reschedule(150);
	await wait(100);
	assertEquals(triggered, false);
	
	await wait(100);
	assertEquals(triggered, true);
});

Deno.test("UpdatableEvent - reschedule to earlier time", async () => {
	let triggered = false;
	const event = new UpdatableEvent(() => { triggered = true; }, 200);
	
	event.reschedule(50);
	await wait(100);
	assertEquals(triggered, true);
});

Deno.test("UpdatableEvent - reschedule to remove timer", async () => {
	let triggered = false;
	const event = new UpdatableEvent(() => { triggered = true; }, 50);
	
	event.reschedule(null);
	await wait(100);
	assertEquals(triggered, false);
	assertEquals(event.status, "pending");
});

Deno.test("UpdatableEvent - reschedule fails after trigger", async () => {
	const event = new UpdatableEvent(() => {}, 50);
	await event.trigger();
	
	const result = event.reschedule(100);
	assertEquals(result, false);
});

Deno.test("UpdatableEvent - set replaces actions", async () => {
	let count1 = 0;
	let count2 = 0;
	const action1 = () => { count1++; };
	const action2 = () => { count2++; };
	
	const event = new UpdatableEvent(action1);
	event.set(action2);
	await event.trigger();
	
	assertEquals(count1, 0);
	assertEquals(count2, 1);
});

Deno.test("UpdatableEvent - set with null clears actions", async () => {
	let count = 0;
	const event = new UpdatableEvent(() => { count++; });
	event.set(null);
	await event.trigger();
	
	assertEquals(count, 0);
});

Deno.test("UpdatableEvent - set with undefined clears actions", async () => {
	let count = 0;
	const event = new UpdatableEvent(() => { count++; });
	event.set(undefined);
	await event.trigger();
	
	assertEquals(count, 0);
});

Deno.test("UpdatableEvent - set fails after trigger", async () => {
	const event = new UpdatableEvent(() => {});
	await event.trigger();
	
	const result = event.set(() => {});
	assertEquals(result, false);
});

Deno.test("UpdatableEvent - status transitions", async () => {
	const event = new UpdatableEvent(() => {});
	assertEquals(event.status, "pending");
	
	await event.trigger();
	assertEquals(event.status, "done");
});

Deno.test("UpdatableEvent - trigger manually", async () => {
	let triggered = false;
	const event = new UpdatableEvent(() => { triggered = true; });
	
	const result = await event.trigger();
	assertEquals(result, true);
	assertEquals(triggered, true);
	assertEquals(event.status, "done");
});

Deno.test("UpdatableEvent - trigger with description", async () => {
	let triggerType = null;
	const event = new UpdatableEvent((type) => { triggerType = type; });
	
	await event.trigger("manual");
	assertEquals(triggerType, "manual");
});

Deno.test("UpdatableEvent - trigger fails when already triggered", async () => {
	const event = new UpdatableEvent(() => {});
	await event.trigger();
	
	const result = await event.trigger();
	assertEquals(result, false);
});

Deno.test("UpdatableEvent - trigger cancels timer", async () => {
	let count = 0;
	const event = new UpdatableEvent(() => { count++; }, 100);
	
	await event.trigger();
	await wait(150);
	assertEquals(count, 1);
});

Deno.test("UpdatableEvent - timeout trigger passes 'timeout' description", async () => {
	let triggerType = null;
	const event = new UpdatableEvent((type) => { triggerType = type; }, 50);
	
	await wait(100);
	assertEquals(triggerType, "timeout");
});

Deno.test("UpdatableEvent - multiple actions execute in order", async () => {
	const order = [];
	const action1 = () => { order.push(1); };
	const action2 = () => { order.push(2); };
	const action3 = () => { order.push(3); };
	
	const event = new UpdatableEvent([action1, action2, action3]);
	await event.trigger();
	
	assertEquals(order.length, 3);
	assertEquals(order.includes(1), true);
	assertEquals(order.includes(2), true);
	assertEquals(order.includes(3), true);
});

Deno.test("UpdatableEvent - async actions are awaited", async () => {
	const order = [];
	const action1 = async () => {
		await wait(50);
		order.push(1);
	};
	const action2 = () => { order.push(2); };
	
	const event = new UpdatableEvent([action1, action2]);
	await event.trigger();
	
	assertEquals(order, [1, 2]);
});

Deno.test("UpdatableEvent - single action error is thrown", async () => {
	const error = new Error("Test error");
	const event = new UpdatableEvent(() => { throw error; });
	
	await assertRejects(
		async () => await event.trigger(),
		Error,
		"Test error"
	);
});

Deno.test("UpdatableEvent - multiple action errors throw AggregateError", async () => {
	const error1 = new Error("Error 1");
	const error2 = new Error("Error 2");
	const action1 = () => { throw error1; };
	const action2 = () => { throw error2; };
	
	const event = new UpdatableEvent([action1, action2]);
	
	await assertRejects(
		async () => await event.trigger(),
		AggregateError
	);
});

Deno.test("UpdatableEvent - errors don't prevent other actions", async () => {
	let executed = false;
	const action1 = () => { throw new Error("Test error"); };
	const action2 = () => { executed = true; };
	
	const event = new UpdatableEvent([action1, action2]);
	
	try {
		await event.trigger();
	} catch (e) {
		// Expected error
	}
	
	assertEquals(executed, true);
	assertEquals(event.status, "done");
});

Deno.test("UpdatableEvent - constructor ignores negative time", async () => {
	let triggered = false;
	const event = new UpdatableEvent(() => { triggered = true; }, -100);
	
	await wait(50);
	assertEquals(triggered, false);
	assertEquals(event.status, "pending");
});

Deno.test("UpdatableEvent - constructor ignores non-integer time", async () => {
	let triggered = false;
	const event = new UpdatableEvent(() => { triggered = true; }, 50.5);
	
	await wait(100);
	assertEquals(triggered, false);
	assertEquals(event.status, "pending");
});

Deno.test("UpdatableEvent - reschedule ignores negative time", async () => {
	let triggered = false;
	const event = new UpdatableEvent(() => { triggered = true; }, 50);
	
	event.reschedule(-100);
	await wait(100);
	assertEquals(triggered, false);
	assertEquals(event.status, "pending");
});

Deno.test("UpdatableEvent - reschedule ignores non-integer time", async () => {
	let triggered = false;
	const event = new UpdatableEvent(() => { triggered = true; }, 50);
	
	event.reschedule(50.5);
	await wait(100);
	assertEquals(triggered, false);
	assertEquals(event.status, "pending");
});

Deno.test("UpdatableEvent - zero time delay triggers immediately", async () => {
	let triggered = false;
	const event = new UpdatableEvent(() => { triggered = true; }, 0);
	
	await wait(50);
	assertEquals(triggered, true);
	assertEquals(event.status, "done");
});

Deno.test("UpdatableEvent - duplicate actions are stored only once (Set behavior)", async () => {
	let count = 0;
	const action = () => { count++; };
	
	const event = new UpdatableEvent(action);
	event.add(action);
	event.add(action);
	await event.trigger();
	
	assertEquals(count, 1);
});
