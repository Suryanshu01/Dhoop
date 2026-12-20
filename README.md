# Dhoop

**How much winter sun is left on this seat, and when is it worth moving?**

![Dhoop’s illustrated Chandigarh courtyard with the selected bench marked](demo/cover.jpg)

At 2 PM, a tree shades the library steps. A three-minute walk brings you to a lawn with 74 minutes of sunshine left. The original seat will get another 30 minutes if you stay. Dhoop compares both choices and shows the **44 minutes you gain by moving**.

[Submission writeup](SUBMISSION.md) · [Replay the demo](DEMO.md) · [Sources and credits](CREDITS.md)

## Try it in a minute

Download the repository, extract it and open [dist/index.html](dist/index.html) in a modern browser. No installation, API key or location permission is required for the demo.

1. At the default Chandigarh view, choose **Preview the switch** to see where to move.
2. Return to **Library steps** and choose **Explore the winter**. Drag the date from December into March.
3. Choose **Add a view** and **Practise on a sample image**. Select **Mark the sun** and tap its centre to estimate the camera direction.

## Use your own photo

To try a photo, choose Add a view. Start with a landscape image from your seat. Include sky, rooftops or trees, and keep the horizon level. Choose the city first. Confirm your lens's horizontal field of view and direction relative to true north. The image must be uncropped or the field of view adjusted for the crop. The orange line should separate open sky from obstructions. Redraw any mistakes and use Undo if needed.

If the sun already appears in the image, supply its capture date and time in IST. Press Mark the sun and tap the centre. Dhoop uses the implied solar ray to estimate the bearing and camera pitch. A separate date picker sets the forecast date. JPEG metadata can prefill some fields. Confirm them, especially for images captured outside IST or shared through a messenger. The camera model assumes no roll, no lens distortion and a known field of view. Avoid looking at the sun.

Up to four views can be compared in a session. The first personal image replaces the illustrated examples. Use distinct seat names. Photos remain in tab memory until removed, reloaded or the page is left. The comparison assumes a user-specified transfer time. It subtracts sun that would return to the first seat before the second sunny stretch ends. It makes no net-gain claim if the original view loses coverage during that interval. The day view uses one-minute steps and the season uses five-minute samples. Expect small rounding differences.

## Verify the build

Use Node.js 22 or 24. There are no npm dependencies.

```sh
node --test test.js
node replay.js
node package-release.js
node verify-release.js
```

The release script writes `release/Dhoop.html` for offline use and `release/Dhoop-CloudFormation.json` for the AWS console. The offline file embeds both pages. Generated outputs are excluded from Git.

## AWS architecture

AWS SAM defines one Node.js Lambda function behind an API Gateway HTTP API. The browser and the function share the same solar model. The static app computes forecasts in the browser. Pages served by the handler call the API with numeric data and can fall back to local calculations.

The demo used a successful SAM CLI build and AWS CloudFormation template validation in Mumbai. The replay executed the built Lambda handler locally. No live API deployment is claimed.

### Reproduce the local SAM build

```sh
sam validate --lint --region ap-south-1
sam build
node replay.js --sam
```

With Docker running, use `sam local start-api --region ap-south-1` to test the full HTTP path at [localhost](http://127.0.0.1:3000/). The first invocation can take longer while SAM downloads the runtime image.

### CloudFormation console

1. Sign in to [AWS CloudFormation](https://console.aws.amazon.com/cloudformation/home?region=ap-south-1). Create a stack with new resources. Select the existing-template option and upload release/Dhoop-CloudFormation.json. The console may store the template in S3.
2. Use a unique stack name. Inspect the change set and IAM role before proceeding. This creates a **public** HTTP API with a Lambda function, implicit execution role and logging. Do not embed secrets. Public traffic, API requests, storage and logs can incur charges. Set a budget and limit exposure.
3. When the stack completes, open PlannerUrl under Outputs. Select Explore the winter. Look for a Lambda request ID alongside the sampling count. Check the same ID in CloudWatch. A local fallback message means the request did not succeed.
4. Delete the stack after use. Check retained logs and the S3 template object separately. Do not remove shared buckets.

The generated template uses the AWS SAM transform with an inline Node.js function. It is designed for the console file upload, not pasted into a direct request body. A full deployment requires an AWS account. No secrets are bundled.

### What runs where

| Component | Responsibility |
| --- | --- |
| Browser | Decode photo, extract and correct skyline, calibrate camera, render scene, preview transitions and estimate sensitivity |
| POST /api/lens | Compute the day's visible and occluded intervals from numeric skylines for up to four seats |
| POST /api/winter | Project the sun through the skyline 27,180 times in a normal winter, 27,360 in a leap winter |
| GET /api/plan | Evaluate walking routes and sunny stops on the illustrative campus network |
| API Gateway + Lambda | Serve both interfaces and the three analysis endpoints using one origin |

The API version transmits coordinates, forecast date, camera geometry and numeric skyline samples. It never includes the original photo, image bytes, seat name, raw EXIF or capture time in the API request. Infrastructure may retain ordinary HTTP logs. The app logs only request IDs, modes or paths and counts. The standalone build has no remote analysis requests.

## How it works and limits

- `dist/model.js` implements solar geometry from [NOAA's fractional-year equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). All clocks are IST. The coordinate picker is scoped to India.
- `dist/lens-engine.js` separates sky connected to the upper edge from obstructions, removes isolated objects, and projects solar rays into a pinhole camera or an illustrated panorama. Each column uses one opaque boundary. Overhangs, gaps below tree branches, reflections, pale facades and haze can fool the model. Manual corrections matter. The ±3° check varies bearing alone and is not a statistical confidence interval.
- `dist/photo-meta.js` reads local JPEG timestamp and equivalent focal length hints when present. It ignores GPS tags. `dist/lens.js` and `dist/courtyard.js` implement the interactive forecast and the original illustrations. They assume a clear sky, static geometry and no new foliage. Weather and actual exposure can differ.
- The campus map samples at intervals of at most two metres with one-minute shadow updates at 1.25 m/s. It explores simple paths up to 40% longer than the shortest, taking the highest sunlit fraction. This exhaustive search is meant for small networks. Six demonstration seats are checked with reverse rays.
- The PEC scene is **schematic**. [PEC facilities](https://pec.ac.in/campus) and its [campus diagram](https://pec.ac.in/sites/default/files/pdf/brochure_cc_2019-ilovepdf-compressed.pdf#page=7) informed place names. The [campus reference point](https://mapcarta.com/W129857583) is from Mapcarta / OpenStreetMap contributors ([ODbL](https://www.openstreetmap.org/copyright)). Building dimensions, placement, paths, orientation, trees and seating are illustrative. Do not use for navigation.
- References include [EXIF tag documentation](https://exiftool.org/TagNames/EXIF.html), [AWS SAM](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-resource-function.html) and [CloudFormation limits](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/cloudformation-limits.html). No third-party photo is distributed. The practice view is an illustration with a synthetic sun for calibration.

## Reproducibility

Tests cover every ordered pair of campus destinations, projection and inverse calibration, skyline extraction on synthetic scenes, clipped fields of view, leap years, seat-switch arithmetic, JPEG tags and API validation. They establish internal consistency. Outdoor accuracy is unmeasured. See [the replay and field protocol](DEMO.md). OpenAI ChatGPT and Codex assisted with design, code, tests and documentation.
