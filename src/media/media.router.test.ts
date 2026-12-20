import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });
});

describe("GET /media sorted by rating", () => {
  // Created oldest to newest.
  beforeEach(async () => {
    const items = [
      { title: "Unrated old", status: "completed" },
      { title: "Four old", status: "completed", rating: 4 },
      { title: "Two", status: "completed", rating: 2 },
      { title: "Planned", status: "planned" },
      { title: "Five", status: "completed", rating: 5 },
      { title: "Four new", status: "completed", rating: 4 },
      { title: "Unrated new", status: "completed" },
    ];
    for (const item of items) {
      await agent.post("/media").send({ type: "book", ...item });
    }
  });

  function titles(res: request.Response): string[] {
    return (res.body as { items: { title: string }[] }).items.map(
      (item) => item.title,
    );
  }

  it("keeps the newest first order without sort", async () => {
    const res = await agent.get("/media?order=asc");

    expect(titles(res)).toEqual([
      "Unrated new",
      "Four new",
      "Five",
      "Planned",
      "Two",
      "Four old",
      "Unrated old",
    ]);
  });

  it("sorts highest rating first by default, unrated items last", async () => {
    const res = await agent.get("/media?sort=rating");

    expect(titles(res)).toEqual([
      "Five",
      "Four new",
      "Four old",
      "Two",
      "Unrated new",
      "Planned",
      "Unrated old",
    ]);
  });

  it("sorts lowest rating first, unrated items still last", async () => {
    const res = await agent.get("/media?sort=rating&order=asc");

    expect(titles(res)).toEqual([
      "Two",
      "Four new",
      "Four old",
      "Five",
      "Unrated new",
      "Planned",
      "Unrated old",
    ]);
  });

  it("works with the status filter and pagination", async () => {
    const res = await agent.get(
      "/media?sort=rating&order=asc&status=completed&page=2&perPage=2",
    );

    expect(titles(res)).toEqual(["Four old", "Five"]);
    expect(res.body).toMatchObject({
      page: 2,
      perPage: 2,
      totalItems: 6,
      totalPages: 3,
    });
  });

  it("treats empty sort and order values as absent", async () => {
    const res = await agent.get("/media?sort=&order=");

    expect(res.status).toBe(200);
    expect(titles(res)[0]).toBe("Unrated new");
  });

  it("rejects an unknown sort value", async () => {
    const res = await agent.get("/media?sort=title");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.sort");
  });

  it("rejects an unknown order value", async () => {
    const res = await agent.get("/media?sort=rating&order=up");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.order");
  });

  it("ignores an unknown query parameter", async () => {
    const res = await agent.get("/media?sort=rating&foo=bar");

    expect(res.status).toBe(200);
    expect(titles(res)[0]).toBe("Five");
  });
});

describe("GET /media filtered by type", () => {
  // Created oldest to newest.
  beforeEach(async () => {
    const items = [
      { title: "Dune", type: "book", status: "completed", rating: 3 },
      { title: "Alien", type: "movie", status: "completed", rating: 5 },
      { title: "Emma", type: "book", status: "planned" },
      { title: "Dark", type: "series", status: "in_progress" },
      { title: "Hobbit", type: "book", status: "completed", rating: 5 },
      { title: "Hades", type: "game", status: "planned" },
    ];
    for (const item of items) {
      await agent.post("/media").send(item);
    }
  });

  function titles(res: request.Response): string[] {
    return (res.body as { items: { title: string }[] }).items.map(
      (item) => item.title,
    );
  }

  it("lists items of all types without the filter", async () => {
    const res = await agent.get("/media");

    expect(res.body).toMatchObject({ totalItems: 6 });
  });

  it("lists only items of the requested type", async () => {
    const res = await agent.get("/media?type=book");

    expect(titles(res)).toEqual(["Hobbit", "Emma", "Dune"]);
    expect(res.body).toEqual({
      items: expect.any(Array) as unknown,
      page: 1,
      perPage: 20,
      totalItems: 3,
      totalPages: 1,
    });
  });

  it("works with the status filter", async () => {
    const res = await agent.get("/media?type=book&status=completed");

    expect(titles(res)).toEqual(["Hobbit", "Dune"]);
  });

  it("works with rating sort", async () => {
    const res = await agent.get("/media?type=book&sort=rating&order=asc");

    expect(titles(res)).toEqual(["Dune", "Hobbit", "Emma"]);
  });

  it("works with pagination and counts only matching items", async () => {
    const res = await agent.get("/media?type=book&page=2&perPage=2");

    expect(titles(res)).toEqual(["Dune"]);
    expect(res.body).toMatchObject({
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("returns no items for a page after the last one", async () => {
    const res = await agent.get("/media?type=book&page=3&perPage=2");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ items: [], totalItems: 3 });
  });

  it("returns an empty list when no item matches", async () => {
    const res = await agent.get("/media?type=game&status=completed");

    expect(res.body).toMatchObject({
      items: [],
      totalItems: 0,
      totalPages: 0,
    });
  });

  it("treats an empty type value as absent", async () => {
    const res = await agent.get("/media?type=");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ totalItems: 6 });
  });

  it.each(["film", "Book"])("rejects the type value %s", async (type) => {
    const res = await agent.get(`/media?type=${type}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
  });

  it("never lists another user's items", async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Ulysses", type: "book" });

    const res = await agent.get("/media?type=book");

    expect(titles(res)).toEqual(["Hobbit", "Emma", "Dune"]);
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
