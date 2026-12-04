import assert from "node:assert";

import jsdom_global from "jsdom-global";
import { DataSet } from "vis-data/esnext";

import Timeline from "../lib/timeline/Timeline.js";

const internals = {};

describe("Timeline", () => {
  before(() => {
    internals.jsdom = jsdom_global({
      pretendToBeVisual: true,
    });
    global["Element"] = window.Element;
    global["requestAnimationFrame"] = (cb) => {
      cb();
    };
  });

  after(() => {
    internals.jsdom();
  });

  it("should not throw when updating data in close succession", (done) => {
    const timeline = new Timeline(document.createElement("div"), []);

    const events = [
      { start: new Date(), id: 1 },
      { start: new Date(), id: 2 },
    ];

    timeline.setItems(new DataSet(events));

    setTimeout(() => {
      timeline.setItems(
        new DataSet([
          { start: new Date(), id: 3 },
          { start: new Date(), id: 4 },
          { start: new Date(), id: 5 },
        ]),
      );

      done();
    }, 5);

    timeline.setSelection([events[0].id], { animation: false });
  });

  it("keeps explicitly hidden nested groups hidden after collapsing and expanding", () => {
    const groups = new DataSet([
      { id: "parent", content: "Parent", nestedGroups: ["shown", "hidden"] },
      { id: "shown", content: "Shown" },
      { id: "hidden", content: "Hidden", visible: false },
    ]);
    const timeline = new Timeline(document.createElement("div"), [], groups);
    try {
      const itemSet = timeline.itemSet;
      itemSet.toggleGroupShowNested(itemSet.groups.parent, false);
      assert.deepStrictEqual(timeline.groupsData.getIds(), ["parent"]);
      itemSet.toggleGroupShowNested(itemSet.groups.parent, true);
      assert.deepStrictEqual(timeline.groupsData.getIds().toSorted(), [
        "parent",
        "shown",
      ]);
      assert.strictEqual(groups.get("hidden").visible, false);
      assert.strictEqual(itemSet.groups.hidden, undefined);
      assert.ok(itemSet.groups.shown);
    } finally {
      timeline.destroy();
    }
  });

  it("honors visibility updates made while a nested branch is collapsed", () => {
    const groups = new DataSet([
      {
        id: "parent",
        content: "Parent",
        nestedGroups: ["child"],
        showNested: false,
      },
      {
        id: "child",
        content: "Child",
        nestedGroups: ["first", "second"],
        showNested: false,
      },
      { id: "first", content: "First" },
      { id: "second", content: "Second", visible: false },
    ]);
    const timeline = new Timeline(document.createElement("div"), [], groups);
    try {
      groups.update([
        { id: "first", visible: false },
        { id: "second", visible: true },
      ]);
      assert.deepStrictEqual(timeline.groupsData.getIds(), ["parent"]);
      const itemSet = timeline.itemSet;
      itemSet.toggleGroupShowNested(itemSet.groups.parent, true);
      assert.deepStrictEqual(timeline.groupsData.getIds().toSorted(), [
        "child",
        "parent",
      ]);
      itemSet.toggleGroupShowNested(itemSet.groups.child, true);
      assert.deepStrictEqual(timeline.groupsData.getIds().toSorted(), [
        "child",
        "parent",
        "second",
      ]);
      assert.strictEqual(itemSet.groups.first, undefined);
      assert.ok(itemSet.groups.second);
    } finally {
      timeline.destroy();
    }
  });

  it("setItems(null) should not crash", function () {
    const timeline = new Timeline(document.createElement("div"), []);

    timeline.setItems(null);
  });
  it("setItems(with custom ID property) should work", function () {
    const timeline = new Timeline(document.createElement("div"), []);
    const events = [
      { start: new Date(), fooid: 1 },
      { start: new Date(), fooid: 2 },
    ];
    const dataSet = new DataSet(events, { fieldId: "fooid" });
    timeline.setItems(dataSet);
    timeline.setSelection([2], { animation: false });
    const selectedIds = timeline.getSelection();
    assert(selectedIds.length === 1);
    assert(dataSet.get(selectedIds[0]).fooid === 2);
  });
});
