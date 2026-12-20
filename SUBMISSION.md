# Dhoop — A sunlight forecast for your seat

A weather app can tell you it’s sunny in Chandigarh. It can’t tell you when the tree outside the library will shade your bench. That matters when you study outdoors in winter.

Dhoop traces the skyline in a photo and projects the sun’s path minute by minute. Tap the sun in the image and Dhoop estimates the camera’s direction from the time, location and lens width. The photo stays on your device.

In the illustrated demo, shade arrives at 2 PM. Walk three minutes to the lawn and you get 74 minutes of sun. Stay put and the sun comes back for 30 minutes. Moving is worth 44 extra minutes.

I used AWS SAM CLI to build the Lambda planner for API Gateway. AWS CloudFormation validated the template in Mumbai. A local run checked 27,180 solar positions across 151 days for the winter calendar.

OpenAI ChatGPT and Codex assisted with design, coding, testing and documentation. Demo credits are in CREDITS.md.
