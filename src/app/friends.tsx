// Friends: people you travel with, plus requests.
import { useState } from 'react';
import { Avatar, Body, Button, Card, H2, ListItem, Row, Screen } from '@/components/ui';
import { FRIENDS, MEMBERS } from '@/data/sample';

export default function Friends() {
  const [accepted, setAccepted] = useState<string[]>([]);
  const requests = FRIENDS.filter((f) => ['noah', 'elena'].includes(f.id));
  const friends = [...MEMBERS.filter((m) => ['maya', 'priya'].includes(m.id)), ...FRIENDS.filter((f) => f.id === 'omar' || accepted.includes(f.id))];

  return (
    <Screen>
      <Card>
        <H2>Your friend code</H2>
        <Body>Share this so friends can find you: <Body bold>JESSE-4821</Body></Body>
      </Card>
      {requests.some((r) => !accepted.includes(r.id)) && (
        <Card>
          <H2>Requests</H2>
          {requests.filter((r) => !accepted.includes(r.id)).map((r) => (
            <Row key={r.id}>
              <Avatar id={r.id} name={r.name} color={r.color} />
              <Body bold>{r.name} · {r.country}</Body>
              <Button label="Accept" onPress={() => setAccepted([...accepted, r.id])} />
            </Row>
          ))}
        </Card>
      )}
      <Card>
        <H2>Friends</H2>
        {friends.map((f) => (
          <ListItem key={f.id} title={f.name} subtitle={f.country} right={<Avatar id={f.id} size={34} name={f.name} color={f.color} />} />
        ))}
      </Card>
    </Screen>
  );
}
