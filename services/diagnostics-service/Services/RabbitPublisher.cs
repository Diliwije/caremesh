using System.Text;
using System.Text.Json;
using RabbitMQ.Client;

namespace DiagnosticsService.Services;

public class RabbitPublisher(IConfiguration config)
{
    private const string QueueName = "caremesh.notifications";

    public async Task PublishNotificationAsync(string userId, string eventType, string message)
    {
        var factory = new ConnectionFactory
        {
            HostName = config["RabbitMQ:Host"] ?? "localhost",
            Port = int.Parse(config["RabbitMQ:Port"] ?? "5672"),
            UserName = config["RabbitMQ:User"] ?? "caremesh",
            Password = config["RabbitMQ:Password"] ?? "caremesh_pass"
        };

        await using var connection = await factory.CreateConnectionAsync();
        await using var channel = await connection.CreateChannelAsync();

        await channel.QueueDeclareAsync(
            queue: QueueName,
            durable: true,
            exclusive: false,
            autoDelete: false,
            arguments: null
        );

        var payload = JsonSerializer.Serialize(new { userId, eventType, message });
        var body = Encoding.UTF8.GetBytes(payload);

        var props = new BasicProperties { ContentType = "application/json", DeliveryMode = DeliveryModes.Persistent };

        await channel.BasicPublishAsync(
            exchange: string.Empty,
            routingKey: QueueName,
            mandatory: false,
            basicProperties: props,
            body: body
        );
    }
}