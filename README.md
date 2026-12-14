# Culturally Connect PNG

Culturally Connect PNG is a student prototype for exploring and preserving oral histories, languages, and cultural knowledge. The interactive map links to 22 Papua New Guinea and 14 Fiji province pages. Each page has a short illustrated story with playback controls and a readable transcript.

## Run the sample-data preview

Use **Node.js 24 LTS**, Git, and Corepack. Run these commands in a terminal:

```sh
git clone --branch sebastien-preview https://github.com/darolawei/CulturallyConnectPNG.git
cd CulturallyConnectPNG
corepack pnpm install --frozen-lockfile
corepack pnpm --filter @workspace/culturally-connect-png run build
node demo/preview.mjs
```

If `corepack` is unavailable, install the pinned package manager with `npm install --global pnpm@11.1.0` and use `pnpm` in place of `corepack pnpm`.

Open [http://127.0.0.1:4173](http://127.0.0.1:4173), choose **Continue as guest**, and select a province on the map. Scroll to its illustrated short. The preview uses sample records and runs locally without a database or API keys. The full app is required for accounts, contributions, moderation, and AI. Press **Ctrl+C** in the terminal to stop the preview.

If port 4173 is in use, run `node demo/preview.mjs 4174` and open [http://127.0.0.1:4174](http://127.0.0.1:4174).

## Run the full app

Create a development database in PostgreSQL. In the repository root, add a `.env` file using your own local database credentials:

```dotenv
DATABASE_URL=postgresql://ccpng:your-local-password@localhost:5432/culturally_connect_png
PORT=8081
```

After installing dependencies and building the frontend as above, run:

```sh
corepack pnpm --filter @workspace/db run setup
corepack pnpm --filter @workspace/db run seed
corepack pnpm --filter @workspace/api-server run build
node --env-file=.env artifacts/api-server/dist/index.mjs
```

Open [http://localhost:8081](http://localhost:8081). See the [setup guide](SETUP.md#8-archive-accounts) for staff accounts. An optional `VITE_GOOGLE_MAPS_API_KEY` enables the in-page live satellite map at frontend build time. The province overview and satellite links work without that key.

## Language documentation pilot

One possible collaboration with DIG4EL is to choose a short questionnaire with a participating language community, prepare a small set of speaker-approved sentences and translations, and review what the input supports with speakers and a linguist. The current archive offers a place to explore that workflow. [DIG4EL research prototype](https://github.com/alterfero/dig4el/tree/v1.1.2)

The animated shorts are original fiction. Clothing, colors, and motifs are stylised, and dress and storytelling practices vary by community. The public reference material covers regional cultural events, selected PNG dress and adornments, and sulu and craft traditions in Fiji. [PNG Tourism Promotion Authority](https://papuanewguinea.travel/cultural-tours/) · [Australian Museum collection exhibition](https://australian.museum/about/history/exhibitions/birds-of-paradise/) · [Tourism Fiji](https://www.fiji.travel/things-to-do/shopping/buying-souvenirs-in-fiji-guide)
