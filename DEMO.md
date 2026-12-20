# Reproduce the demo

Dhoop defaults to Chandigarh on 18 December 2026, at noon IST. No location permission or personal photo is needed to follow the examples.

## The seat decision

1. Open `dist/index.html` and leave **Library steps** selected. The illustrated tree crosses the sun’s path at 2 PM.
2. Select **Preview the switch**. The timeline advances to 2:03 PM at **East lawn**, accounting for a three-minute walk.
3. Compare the same period at both seats.

| Decision at 2 PM | Direct sunlight before 3:17 PM | Minutes |
| --- | --- | ---: |
| Walk to East lawn | 2:03 to 3:17 PM | 74 |
| Stay at Library steps | 2:15 to 2:45 PM | 30 |
| Gain from moving | 74 minus 30 | **44** |

The model treats positions outside the image as unknown. It withholds the gain if the starting view does not cover the comparison interval.

## The camera as a compass

Select **Add a view**, **Practise on a sample image**, then **Mark the sun**. Tap the centre of the sun in the illustration. A centred tap should give a bearing near 187°. The 3° sensitivity check shows how a change in camera bearing affects the estimated time that shade arrives.

The separate roofline sequence in the film uses [a photograph of PEC’s academic wing](https://commons.wikimedia.org/wiki/File:Punjab_Engineering_College_-_Academic_Wing_-1.jpg). To repeat that edit, choose the photo in **Add a view** and move **Sky detection** to the right until the line follows the sloping roof. This demonstrates skyline detection. The photograph was not used to measure outdoor accuracy.

## Winter and walking

Reload the default example. Choose **Explore the winter** for the library view. The seasonal planner samples every five minutes from 5 AM until 8 PM IST. One column represents one day. A day has 180 samples, so the 151 columns in this winter require 27,180 projections. The day view uses one-minute intervals, which can produce slightly different totals.

Open **Campus walks** and compare **Computer Centre** to **Auditorium** at noon on the same date. The shortest walk is 4m 36s with 37% in sun. The sunnier walk is 4m 51s with 86% in sun. That is an estimated 150 additional seconds of sunlight for 15 seconds of extra walking on the schematic network. The locator maps in the video show the real campus. The route comparison uses illustrative building and tree geometry.

## Check the numbers

Run these commands from the repository root with Node.js 22 or 24. The second pair requires AWS SAM CLI.

```sh
node --test test.js
node replay.js
sam build
node replay.js --sam
```

The [input fixture](demo/chandigarh.json) contains the numeric outlines of the two original illustrations as sent by the browser. The replay passes API Gateway events to the handler and asserts the seat, season and walking results. With `--sam` it loads the built handler from `.aws-sam/build/Planner`. The local replay needs neither cloud credentials nor Docker.

## How to test a prediction outdoors

Choose a fixed seat on a clear day, with a sharp roof edge and a level view. Confirm location, lens width and camera direction. Save the predicted transition before it happens. From the same position, record the last sunny minute and the first shaded minute. Report the difference, including misses. Mark observations obscured by clouds or people as inconclusive.
