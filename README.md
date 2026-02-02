# UpdatableEvent

A flexible JavaScript class for managing events where timing and actions can be dynamically updated before execution.

## Features

- **Flexible Triggering**: Events can be triggered manually or automatically after a time delay
- **Dynamic Scheduling**: Reschedule timed events before they execute
- **Action Management**: Add, remove, or replace actions until the event is triggered
- **Async Support**: Actions can be async functions with proper awaiting between each action
- **Error Handling**: Gracefully handles errors with single Error or AggregateError for multiple failures
- **Status Tracking**: Monitor event lifecycle through status property

## Installation

```javascript
import { UpdatableEvent } from './src/updatable-event.esm.js';
```

## Use Case Example

Implementing a single-timeout handler that must react differently as main-thread execution progresses through different steps of a multi-step process:

```javascript
import { UpdatableEvent } from './src/updatable-event.esm.js';

// Create a timeout that will execute if user doesn't complete the form in 30 seconds
const timeoutEvent = new UpdatableEvent(
  () => console.log('Form timeout - showing help'),
  30000
);

// User starts filling out personal info
function onPersonalInfoStep() {
  // Update the timeout action for this step
  timeoutEvent.set(() => {
    console.log('Still on personal info - highlighting required fields');
    highlightRequiredFields('personal-info');
  });
}

// User moves to payment step
function onPaymentStep() {
  // Update the timeout action for payment step
  timeoutEvent.set(() => {
    console.log('Payment step timeout - showing payment help');
    showPaymentHelp();
  });
  // Give more time for payment step
  timeoutEvent.reschedule(60000);
}

// User completes the form
function onFormComplete() {
  // Cancel the timeout since form is complete
  timeoutEvent.cancel();
}
```

## API Reference

### Constructor

#### `new UpdatableEvent(actions, time)`

Creates a new updatable event.

**Parameters:**
- `actions` (Function|Function[]): Initial action(s) to execute when triggered
- `time` (number, optional): Time delay in milliseconds before auto-triggering (must be non-negative integer)

**Example:**
```javascript
// Manual trigger only
const event1 = new UpdatableEvent(() => console.log('Triggered!'));

// Auto-trigger after 5 seconds
const event2 = new UpdatableEvent(() => console.log('Timeout!'), 5000);

// Multiple actions
const event3 = new UpdatableEvent([
  () => console.log('First'),
  () => console.log('Second')
]);
```

### Methods

#### `add(actions)`

Adds new action(s) to the event. Only works while event is pending.

**Parameters:**
- `actions` (Function|Function[]): Action(s) to add

**Returns:** `boolean` - `true` if successful, `false` if event is no longer pending

**Example:**
```javascript
const event = new UpdatableEvent(() => console.log('First'));
event.add(() => console.log('Second'));
event.add([
  () => console.log('Third'),
  () => console.log('Fourth')
]);
```

#### `remove(actions)`

Removes existing action(s) from the event. Only works while event is pending.

**Parameters:**
- `actions` (Function|Function[]): Action(s) to remove

**Returns:** `boolean` - `true` if successful, `false` if event is no longer pending

**Example:**
```javascript
const action1 = () => console.log('Keep this');
const action2 = () => console.log('Remove this');
const event = new UpdatableEvent([action1, action2]);
event.remove(action2);
```

#### `set(actions)`

Replaces all existing actions with new action(s). Only works while event is pending.

**Parameters:**
- `actions` (Function|Function[]|null|undefined): New action(s) for the event. Pass `null` or `undefined` to clear all actions.

**Returns:** `boolean` - `true` if successful, `false` if event is no longer pending

**Example:**
```javascript
const event = new UpdatableEvent(() => console.log('Old action'));
event.set(() => console.log('New action'));

// Clear all actions
event.set(null);
```

#### `reschedule(time)`

Changes the time delay for the event. Only works while event is pending.

**Parameters:**
- `time` (number|null): New time delay in milliseconds (must be non-negative integer), or `null` to remove the timer

**Returns:** `boolean` - `true` if successful, `false` if event is no longer pending

**Example:**
```javascript
const event = new UpdatableEvent(() => console.log('Triggered'), 5000);

// Extend to 10 seconds
event.reschedule(10000);

// Remove timer (manual trigger only)
event.reschedule(null);
```

#### `trigger(description)`

Manually triggers the event. Only works while event is pending.

**Parameters:**
- `description` (any, optional): Value passed to action functions as their first argument

**Returns:** `Promise<boolean>` - Resolves to `true` if successful, `false` if event is no longer pending

**Example:**
```javascript
const event = new UpdatableEvent((trigger) => {
  console.log('Triggered by:', trigger);
});

await event.trigger('manual');
// Output: "Triggered by: manual"
```

#### `cancel()`

Cancels the event, preventing it from triggering. Clears all actions and timers.

**Returns:** `boolean` - `true` if successful, `false` if event is no longer pending

**Example:**
```javascript
const event = new UpdatableEvent(() => console.log('Never runs'), 5000);
event.cancel();
// Event will never trigger
```

### Properties

#### `status`

Read-only property indicating the current event status.

**Type:** `'pending' | 'cancelled' | 'triggered' | 'done'`

- `'pending'`: Event is waiting to be triggered
- `'cancelled'`: Event was cancelled
- `'triggered'`: Event is currently executing actions
- `'done'`: Event has completed execution

**Example:**
```javascript
const event = new UpdatableEvent(() => console.log('Action'));
console.log(event.status); // "pending"

await event.trigger();
console.log(event.status); // "done"
```

## Behavior Details

### Action Execution

- Actions are stored in a Set, so duplicate function references are only stored once
- Actions execute sequentially in the order they were added
- Async actions are properly awaited before the next action executes
- The trigger type/description is passed as the first argument to each action

### Error Handling

- If a single action throws an error, that error is re-thrown after all actions complete
- If multiple actions throw errors, an `AggregateError` is thrown containing all errors
- Errors in one action don't prevent other actions from executing
- The event status becomes `'done'` even if errors occurred

### Timing

- Time values must be non-negative integers (milliseconds)
- Non-integer or negative values are ignored (no timer is set)
- Zero delay (`0`) triggers the event on the next event loop tick
- Automatic timeout triggers pass `'timeout'` as the description to actions
- Manual triggering or cancellation clears any pending timer

### State Management

- Once an event is triggered or cancelled, it cannot be modified
- All modification methods (`add`, `remove`, `set`, `reschedule`) return `false` after triggering
- The `trigger` method returns `false` if called on a non-pending event

## Testing

Run the test suite with Deno:

```bash
deno test test/updatable-event.test.js
```

## License

MIT License - Copyright (c) 2025 Brian Katzung and Kappa Computer Solutions, LLC

See [LICENSE](LICENSE) file for details.
