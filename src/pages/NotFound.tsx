import { Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, Card, Empty } from '../components/ui'

export default function NotFound() {
  return (
    <Card>
      <Empty
        icon={<Compass className="size-6" />}
        title="Page not found"
        description="The page you're looking for doesn't exist or has moved."
        action={
          <Link to="/">
            <Button variant="primary">Go to dashboard</Button>
          </Link>
        }
      />
    </Card>
  )
}
