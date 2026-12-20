# Sources and credits

## The application

- The solar calculations use [NOAA’s fractional-year solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). The equations are implemented in [model.js](dist/model.js).
- The JPEG reader uses the [EXIF tag reference](https://exiftool.org/TagNames/EXIF.html). The application has no third-party JavaScript runtime dependencies.
- The original courtyard illustrations, practice image and schematic walk map are drawn in code. [PEC’s campus overview](https://pec.ac.in/campus) informed place names. The campus reference point comes from [Mapcarta](https://mapcarta.com/W129857583) and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under ODbL.
- The planner uses [AWS SAM](https://github.com/aws/serverless-application-model) and [AWS SAM CLI](https://github.com/aws/aws-sam-cli). The local build and replay do not require an AWS account.

## Demo film

- The Chandigarh and PEC locator maps use tiles from [OpenStreetMap](https://www.openstreetmap.org). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).
- [Main Entrance of PEC Chandigarh](https://commons.wikimedia.org/wiki/File:Main_Entrance_of_PEC_Chandigarh.jpg) by Pecmaster, via Wikimedia Commons.
- [Punjab Engineering College – Academic Wing –1](https://commons.wikimedia.org/wiki/File:Punjab_Engineering_College_-_Academic_Wing_-1.jpg) by Sarbjit Bahga, via Wikimedia Commons.
- Both photographs and their cropped, annotated adaptations are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). These photos are shown in the video and are not bundled with the application.
- Synthetic narration uses [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) via [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx). The score and effects were composed for this demo. The cover frame uses the original illustrated courtyard.
- Film typefaces [Fraunces](https://github.com/google/fonts/tree/main/ofl/fraunces), [DM Sans](https://github.com/google/fonts/tree/main/ofl/dmsans) and [DM Mono](https://github.com/google/fonts/tree/main/ofl/dmmono) are available under the SIL Open Font License.

## AI assistance

OpenAI ChatGPT and Codex assisted with product design, implementation, tests, documentation and video production. The sunlight forecast uses deterministic geometry and image processing.
