# How to name a cloud

In December 1802 a young pharmacist called **Luke Howard** read a paper in London that gave clouds Latin names. Three of his words still do most of the work:

- *cirrus*, a curl of hair
- *stratus*, a layer
- *cumulus*, a heap

Add *nimbus* for rain and *alto* for the middle of the sky, and you can name almost anything overhead.

## The ten kinds

Every cloud belongs to one of ten kinds. Heights here are for places like Europe and the northern United States. They run higher in the tropics and lower near the poles.

| Cloud | Height of its base | What to look for |
| :-- | --: | :-- |
| Cirrus | above 5 km | White threads and hooks |
| Cirrocumulus | above 5 km | Tiny ripples with no shading |
| Cirrostratus | above 5 km | A thin veil, often with a halo |
| Altocumulus | 2 to 7 km | Rows of small puffs, shaded below |
| Altostratus | 2 to 7 km | A gray sheet with a watery sun |
| Nimbostratus | below 3 km | Dark, even and raining for hours |
| Stratocumulus | below 2 km | Wide lumps with gaps between |
| Stratus | below 2 km | Fog that isn't on the ground |
| Cumulus | below 2 km | Flat base, cauliflower top |
| Cumulonimbus | below 2 km | A tower with a flat anvil on top |

## Use your hand

Three of the ten look alike: ripples, puffs and lumps. Hold your hand out at arm's length, well away from the sun, and cover one piece of cloud.

1. **Smaller than one finger** is cirrocumulus.
2. **One to three fingers** is altocumulus.
3. **Wider than three fingers** is stratocumulus.

> Never look straight at the sun, even through a thin cloud. Stand so a building or a tree hides it.

## Guess the height of a cumulus

Warm air rises and cools until its water turns to droplets. That is where the flat base sits, about 125 m up for every degree Celsius between the temperature and the dew point.

```js
// Height of a fair-weather cumulus base, in meters
function cloudBase(temperature, dewPoint) {
  return 125 * (temperature - dewPoint);
}

cloudBase(24, 12); // 1500
```

Most weather apps list the dew point near the humidity. The rule works for `cumulus` on a sunny afternoon and not for ~~every cloud~~ layers that drifted in from somewhere else.

## What they tell you

- Cirrus that thickens to cirrostratus
  - A ring around the sun or moon is common now.
  - Rain often follows within a day.
- Small cumulus that stay small
  - Fair weather for the rest of the day.
- Cumulus growing taller than they are wide
  - Showers are possible by late afternoon.
  - If the top spreads into an anvil, go indoors.

## Spotted so far

- [x] Cumulus
- [x] Stratus
- [x] Cirrus
- [ ] Cumulonimbus, from a safe distance
- [ ] Cirrostratus with a full halo

---

The World Meteorological Organization keeps the full [International Cloud Atlas](https://cloudatlas.wmo.int) online, with photographs of every kind.
