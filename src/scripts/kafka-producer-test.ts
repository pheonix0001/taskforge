import { kafkaProducer } from "../config/kafka";

export async function sendTestMessage() {
    try{
        await kafkaProducer.connect();

        console.log("Connected to Kafka successfully!");

        const result = await kafkaProducer.send({
            topic: "taskforge-jobs",
            messages: [
                {key: "demo-job-123", 
                    value: JSON.stringify({
                    eventType: "JOB_CREATED",
                    payload: {
                        jobId: "demo-job-123",
                        type: "SEND_EMAIL",
                        },
                    }),
                }
            ],
        });
         // Kafka returns metadata about where the message was written.
        console.log("Message published successfully!");
        console.log("Kafka response:", result);
    } 
    catch (error) {
        console.error("Error sending message to Kafka:", error);
    }finally {
        await kafkaProducer.disconnect();
        console.log("Disconnected from Kafka.");
    }
}
sendTestMessage();