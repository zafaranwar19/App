# Skill: AWS Service Mapping and Deployment

## Principle
Design the logical architecture first. Map it to AWS only after requirements, workload and operating model are understood. AWS service selection must include cost, quotas, failure domains, portability and operational burden.

## Service candidates (not defaults)
- Edge: Route 53, CloudFront, AWS WAF, Shield
- Ingress: ALB or API Gateway
- Identity: Cognito or federation with the enterprise IdP
- Compute: ECS/Fargate, EKS, Lambda or EC2
- Relational OLTP: RDS/Aurora PostgreSQL or MySQL
- Key-value/document: DynamoDB only for access patterns that fit
- Cache: ElastiCache only for measured cacheable workload
- Messaging: SQS, SNS, EventBridge; MSK only when Kafka capabilities/scale justify its operations
- Files: S3 for imports, exports, archives and object data
- Security: IAM, KMS, Secrets Manager, ACM, VPC endpoints
- Operations: CloudWatch, CloudTrail, X-Ray, AWS Config, GuardDuty, Security Hub
- Delivery: IaC, CI/CD, image registry, deployment automation

## Deployment design
Specify:
- AWS account strategy and environment isolation
- VPC, public/private subnets, route tables and endpoints
- Multi-AZ placement and subnet capacity
- Security groups and egress policy
- Private database/broker access
- Service identity and IAM roles
- Secret and key access paths
- Ingress/egress and cross-AZ/Region traffic
- IaC modules, state protection and drift detection
- Blue/green, canary or rolling deployment with rollback
- Database migration compatibility during rolling releases

## Service evaluation criteria
For each selected AWS service document:
- Why it fits this workload
- Alternative considered and reason rejected
- Availability and failure semantics
- Scaling model and hard quotas to verify
- Regional availability and feature differences
- Pricing dimensions and cost drivers
- Operational tasks and required expertise
- Data export/portability and exit plan

## Cost method
Estimate using explicit assumptions:
- Compute hours and scaling profile
- Database instance/storage/IOPS/backup/replica
- Queue requests, payload size and retention
- Object storage and lifecycle
- Data transfer, NAT, endpoints and cross-AZ/Region
- Logs, metrics, traces and retention
- WAF/API requests
- Support plan and operational labour

Do not quote exact current prices without checking the AWS Pricing pages and region. Use a calculator or reproducible cost worksheet for approval.

## Avoid premature complexity
Do not default to Kubernetes, service mesh, MSK, multi-Region active-active, a separate database per tiny module, or serverless for every workload. Select the operating model the team can reliably run.
