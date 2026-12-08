
import "dotenv/config";

import { Kafka, logLevel } from "kafkajs";

// Read the Kafka broker addresses from environment variables.
// Support multiple brokers by separating addresses with commas.
const brokers = (process.env.KAFKA_BROKERS || "localhost:9092")
  .split(",")
  .map((broker) => broker.trim())
  .filter(Boolean);

// Create a Kafka client for our TaskForge application.
export const kafka = new Kafka({
  // Identifies this application in Kafka logs and monitoring.
  clientId: process.env.KAFKA_CLIENT_ID || "taskforge-api",

  // Addresses of the Kafka brokers.
  brokers,

  // Display useful Kafka connection and error information.
  logLevel: logLevel.INFO,
});

// Create a producer that our application can use
// to publish messages to Kafka topics.
export const kafkaProducer = kafka.producer({
  // Topics must be created explicitly rather than automatically.
  allowAutoTopicCreation: false,
});
