using Amazon;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;

namespace DiagnosticsService.Services;

public class S3StorageService(IConfiguration config)
{
    public string GeneratePresignedUrl(string s3Key, HttpVerb verb, int minutes = 15)
    {
        var region = RegionEndpoint.GetBySystemName(config["Aws:Region"] ?? "ap-south-1");
        var accessKey = config["Aws:AccessKey"] ?? "your_access_key";
        var secretKey = config["Aws:SecretKey"] ?? "your_secret_key";
        var bucket = config["Aws:BucketName"] ?? "caremesh-lab-reports";

        using var s3Client = new AmazonS3Client(new BasicAWSCredentials(accessKey, secretKey), region);

        var request = new GetPreSignedUrlRequest
        {
            BucketName = bucket,
            Key = s3Key,
            Verb = verb,
            Expires = DateTime.UtcNow.AddMinutes(minutes)
        };

        return s3Client.GetPreSignedURL(request);
    }
}