/*
 * UpdatableEvent - A class to manage events where timing or eventual action(s) can be updated
 *
 * Key Features
 * - The event can be triggered manually or after a time-delay (uses setTimeout)
 * - A timed event can be rescheduled
 * - Actions may be added, replaced, or removed until triggered
 * - Actions may be async (with await between each action)
 *
 * Copyright 2026 by Kappa Computer Solutions, LLC and Brian Katzung
 */

 export class UpdatableEvent {
	#actions = new Set();
	#status = 'pending';
	#timer = null;

	/**
	 * Create a new updatable event
	 * @param {Function|Function[]} action - The initial action(s) to take
	 * @param {number|*} time - The minimum time (in msec) until the event
	 */
	constructor (actions, time) {
		this.add(actions);
		if (Number.isInteger(time) && time >= 0) {
			this.#timer = setTimeout(() => this.#runActions('timeout'), time);
		}
	}

	/**
	 * Add new actions to the event
	 * @param {Function|Function[]} addActions - The action(s) to be added
	 * @returns {boolean} Whether the actions were successfully added
	 */
	add (addActions) {
		if (this.#status !== 'pending') {
			return false;
		}
		const actions = this.#actions;
		if (!Array.isArray(addActions)) {
			addActions = [addActions];
		}
		for (const action of addActions) {
			if (typeof action === 'function') {
				actions.add(action);
			}
		}
		return true;
	}

	/**
	 * Cancel the event (if it's still pending)
	 */
	cancel () {
		if (this.#status !== 'pending') {
			return false;
		}
		this.#actions.clear();
		clearTimeout(this.#timer);
		this.#status = 'cancelled';
		return true;
	}

	/**
	 * Remove existing actions from the event
	 * @param {Function|Function[]} removeActions - The action(s) to be removed
	 * @returns {boolen} Whether the actions were successfully removed
	 */
	remove (removeActions) {
		if (this.#status !== 'pending') {
			return false;
		}
		const actions = this.#actions;
		if (!Array.isArray(removeActions)) {
			removeActions = [removeActions];
		}
		for (const action of removeActions) {
			actions.delete(action);
		}
		return true;
	}

	/**
	 * Reschedule/deschedule the event time (if it's still pending)
	 * @param {number|*} time - A new time delay (in msec) until the event
	 * @returns {boolean} Whether the event was successfully rescheduled
	 */
	reschedule (time) {
		if (this.#status !== 'pending') {
			return false;
		}
		clearTimeout(this.#timer);
		if (Number.isInteger(time) && time >= 0) {
			this.#timer = setTimeout(() => this.#runActions('timeout'), time);
		} else {
			this.#timer = null;
		}
		return true;
	}

	/**
	 * Run the active actions when the event is triggered
	 * @param {*} [trigger] - The type of trigger
	 */
	async #runActions (trigger) {
		const errors = [];
		this.#status = 'triggered';
		for (const action of this.#actions) {
			try {
				await action(trigger);
			}
			catch (err) {
				errors.push(err);
			}
		}
		this.#status = 'done';
		if (errors.length === 1) {
			throw errors[0];
		} else if (errors.length > 1) {
			throw new AggregateError(errors);
		}
	}

	/**
	 * Replace any existing actions for the event
	 * @param {Function[]} actions - The new action(s) for the event
	 * @returns {boolean} Whether the actions were successfully set
	 */
	set (actions) {
		if (this.#status !== 'pending') {
			return false;
		}
		this.#actions.clear();
		if (actions !== undefined && actions !== null) {
			this.add(actions);
		}
		return true;
	}

	/**
	 * Return the event status
	 * @returns {'pending'|'cancelled'|'triggered'|'done'}
	 */
	get status () {
		return this.#status;
	}

	/**
	 * Manually trigger the event (if it's still pending)
	 * @param {*} [description] - Optional trigger description
	 * @returns {boolean} Whether the event was successfully triggered
	 */
	async trigger (description) {
		if (this.#status !== 'pending') {
			return false;
		}
		clearTimeout(this.#timer);
		await this.#runActions(description);
		return true;
	}
 }
