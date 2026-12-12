import { mkdir, writeFile } from 'node:fs/promises';
import { geoAlbers, geoArea, geoContains, geoPath } from 'd3-geo';
import { feature, mesh, merge } from 'topojson-client';
import world from 'world-atlas/countries-50m.json' with { type: 'json' };
import usa from 'us-atlas/states-10m.json' with { type: 'json' };

const cities = {
	Britain: [
		{ name: 'London', coordinates: [-0.1278, 51.5074], anchor: 'start', dx: 8, dy: -7 },
		{ name: 'Grasmere', coordinates: [-3.0245, 54.4597], anchor: 'end', dx: -8, dy: -7 },
		{ name: 'Nether Stowey', coordinates: [-3.1618, 51.1514], anchor: 'end', dx: -8, dy: 14 },
	],
	America: [
		{ name: 'Concord', coordinates: [-71.3489, 42.4604], anchor: 'end', dx: -9, dy: -8 },
		{ name: 'Boston', coordinates: [-71.0589, 42.3601], anchor: 'start', dx: 9, dy: -8 },
		{ name: 'New York', coordinates: [-74.006, 40.7128], anchor: 'start', dx: 9, dy: 3 },
		{ name: 'Baltimore', coordinates: [-76.6122, 39.2904], anchor: 'end', dx: -9, dy: 13 },
	],
};

const britainFeature = feature(world, world.objects.countries).features.find((item) => String(item.id) === '826');
if (!britainFeature) throw new Error('United Kingdom feature (826) was not found.');
const polygons = britainFeature.geometry.type === 'MultiPolygon' ? britainFeature.geometry.coordinates : [britainFeature.geometry.coordinates];
britainFeature.geometry = { type: 'MultiPolygon', coordinates: polygons.filter((coordinates) => geoArea({ type: 'Polygon', coordinates }) > 1e-7) };
const britainProjection = geoAlbers().rotate([3, 0]).center([0, 54.5]).parallels([50, 60]);
const britainPath = geoPath(britainProjection.fitSize([600, 760], britainFeature)).digits(1);

const excluded = new Set(['02', '15', '60', '66', '69', '72', '78']);
const states = feature(usa, usa.objects.states).features.filter((state) => !excluded.has(String(state.id).padStart(2, '0')));
const contiguous = { type: 'FeatureCollection', features: states };
const americaLand = merge(usa, states.map((state) => usa.objects.states.geometries.find((geometry) => String(geometry.id).padStart(2, '0') === String(state.id).padStart(2, '0'))));
const americaProjection = geoAlbers().parallels([29.5, 45.5]).rotate([96, 0]).center([-0.6, 38.7]);
const americaPath = geoPath(americaProjection.fitSize([760, 480], americaLand)).digits(1);
const americaBorders = geoPath(americaProjection).digits(1)(mesh(usa, usa.objects.states, (a, b) => Boolean(a && b) && a !== b && !excluded.has(String(a.id).padStart(2, '0')) && !excluded.has(String(b.id).padStart(2, '0'))));

function mapData(label, path, land, places, viewBox) {
	const outline = path(land);
	const bounds = path.bounds(land);
	const projectedCities = places.map((city) => {
		if (!geoContains(land, city.coordinates)) throw new Error(`${city.name} is not on the ${label} land geometry.`);
		const [x, y] = path.projection()(city.coordinates);
		console.log(`${label} ${city.name}: ${x.toFixed(1)}, ${y.toFixed(1)} px`);
		return { name: city.name, x: +x.toFixed(1), y: +y.toFixed(1), anchor: city.anchor, dx: city.dx, dy: city.dy };
	});
	console.log(`${label} bounds: [${bounds[0].map((n) => n.toFixed(1)).join(', ')}] to [${bounds[1].map((n) => n.toFixed(1)).join(', ')}] px`);
	console.log(`${label} aspect ratio: ${((bounds[1][0] - bounds[0][0]) / (bounds[1][1] - bounds[0][1])).toFixed(3)}`);
	return { viewBox, outline, cities: projectedCities };
}

const britainMap = mapData('Britain', britainPath, britainFeature, cities.Britain, '0 0 600 760');
const americaMap = mapData('America', americaPath, americaLand, cities.America, '0 0 760 480');
americaMap.borders = americaBorders;

for (const [label, data] of [['Britain', britainMap], ['America', americaMap]]) {
	for (const [pathLabel, value] of Object.entries({ outline: data.outline, ...(data.borders ? { borders: data.borders } : {}) })) {
		const size = Buffer.byteLength(value, 'utf8') / 1024;
		console.log(`${label} ${pathLabel} path: ${size.toFixed(2)} KB`);
		if (size > 60) throw new Error(`${label} ${pathLabel} path is larger than 60 KB.`);
	}
}

await mkdir('src/data', { recursive: true });
await writeFile('src/data/age-maps.js', `export const britainMap = ${JSON.stringify(britainMap)};\nexport const americaMap = ${JSON.stringify(americaMap)};\n`);
await mkdir('public/images/age/maps', { recursive: true });
await writeFile('public/images/age/maps/britain.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${britainMap.viewBox}"><path d="${britainMap.outline}" fill="none" stroke="#c9a24a" stroke-width="1.4"/></svg>\n`);
await writeFile('public/images/age/maps/america.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${americaMap.viewBox}"><path d="${americaMap.outline}" fill="none" stroke="#c9a24a" stroke-width="1.4"/><path d="${americaMap.borders}" fill="none" stroke="#c9a24a" stroke-width=".6"/></svg>\n`);
